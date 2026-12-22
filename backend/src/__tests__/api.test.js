import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const limit = vi.hoisted(() => vi.fn());
vi.mock("../config/upstash.js", () => ({ default: { limit } }));

import { createApp } from "../app.js";
import Movie from "../models/Movie.js";

const validReview = {
  title: "Inception",
  description: "A thief enters dreams.",
  rating: 9,
  name: "Johnny",
  opinion: "Brilliant.",
};

let mongod;
const app = createApp();

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  limit.mockReset();
  limit.mockResolvedValue({ success: true });
  await Movie.deleteMany({});
});

describe("movies API", () => {
  it("creates and returns a review", async () => {
    const res = await request(app).post("/api/movies").send(validReview);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject(validReview);

    const list = await request(app).get("/api/movies");
    expect(list.body).toHaveLength(1);
  });

  it("converts a string rating and trims text", async () => {
    const res = await request(app)
      .post("/api/movies")
      .send({ ...validReview, title: "  Padded  ", rating: "7" });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe("Padded");
    expect(res.body.rating).toBe(7);
  });

  it.each([0, 11, "abc", ""])("rejects rating %j with 400", async (rating) => {
    const res = await request(app).post("/api/movies").send({ ...validReview, rating });
    expect(res.status).toBe(400);
  });

  it("rejects missing fields with 400", async () => {
    const res = await request(app).post("/api/movies").send({ title: "Only title" });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(1);
  });

  it("returns 400 for an invalid id and 404 for an unknown id", async () => {
    expect((await request(app).get("/api/movies/not-an-id")).status).toBe(400);
    const unknown = new mongoose.Types.ObjectId().toString();
    expect((await request(app).get(`/api/movies/${unknown}`)).status).toBe(404);
  });

  it("updates only the provided fields and ignores name", async () => {
    const { body } = await request(app).post("/api/movies").send(validReview);
    const res = await request(app)
      .put(`/api/movies/${body._id}`)
      .send({ rating: 4, name: "Someone else" });
    expect(res.status).toBe(200);

    const updated = await Movie.findById(body._id);
    expect(updated.rating).toBe(4);
    expect(updated.title).toBe(validReview.title);
    expect(updated.name).toBe(validReview.name);
  });

  it("rejects an empty update", async () => {
    const { body } = await request(app).post("/api/movies").send(validReview);
    const res = await request(app).put(`/api/movies/${body._id}`).send({});
    expect(res.status).toBe(400);
  });

  it("deletes a review", async () => {
    const { body } = await request(app).post("/api/movies").send(validReview);
    expect((await request(app).delete(`/api/movies/${body._id}`)).status).toBe(200);
    expect((await request(app).delete(`/api/movies/${body._id}`)).status).toBe(404);
  });

  it("returns a JSON 404 for unknown API routes and 400 for bad JSON", async () => {
    const missing = await request(app).get("/api/nope");
    expect(missing.status).toBe(404);
    expect(missing.body.message).toBe("Route not found");

    const bad = await request(app)
      .post("/api/movies")
      .set("Content-Type", "application/json")
      .send("{not json");
    expect(bad.status).toBe(400);
  });
});

describe("rate limiting", () => {
  it("keys the limiter by client IP and returns 429 when exceeded", async () => {
    limit.mockResolvedValue({ success: false });
    const res = await request(app).get("/api/movies");
    expect(res.status).toBe(429);
    expect(limit).toHaveBeenCalledWith(expect.stringMatching(/\d|:/));
  });

  it("fails open when the limiter errors", async () => {
    limit.mockRejectedValue(new Error("upstash down"));
    const res = await request(app).get("/api/movies");
    expect(res.status).toBe(200);
  });

  it("does not rate limit /health", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(limit).not.toHaveBeenCalled();
  });
});
