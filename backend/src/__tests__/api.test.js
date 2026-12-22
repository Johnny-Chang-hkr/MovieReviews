import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const limit = vi.hoisted(() => vi.fn());
vi.mock("../config/upstash.js", () => ({ default: { limit } }));

process.env.JWT_SECRET = "test-secret";

import { createApp } from "../app.js";
import Movie from "../models/Movie.js";
import User from "../models/User.js";

const validReview = {
  title: "Inception",
  description: "A thief enters dreams.",
  rating: 9,
  opinion: "Brilliant.",
};

let mongod;
const app = createApp();

async function signUp(username = "johnny") {
  const res = await request(app).post("/api/auth/register").send({ username, password: "password123" });
  return { token: res.body.token, user: res.body.user, status: res.status };
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

async function createReview(token, overrides = {}) {
  const res = await request(app)
    .post("/api/movies")
    .set(auth(token))
    .send({ ...validReview, ...overrides });
  return res.body;
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Movie.init();
  await User.init();
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  limit.mockReset();
  limit.mockResolvedValue({ success: true });
  await Movie.deleteMany({});
  await User.deleteMany({});
});

describe("auth", () => {
  it("registers, logs in and returns the current user", async () => {
    const { token, user, status } = await signUp("Johnny");
    expect(status).toBe(201);
    expect(user.username).toBe("Johnny");

    const login = await request(app)
      .post("/api/auth/login")
      .send({ username: "JOHNNY", password: "password123" });
    expect(login.status).toBe(200);

    const me = await request(app).get("/api/auth/me").set(auth(token));
    expect(me.body.user.username).toBe("Johnny");
  });

  it("never exposes the password hash", async () => {
    const res = await request(app).post("/api/auth/register").send({ username: "johnny", password: "password123" });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|password123/);
  });

  it("rejects duplicate usernames case-insensitively", async () => {
    await signUp("johnny");
    expect((await signUp("JOHNNY")).status).toBe(409);
  });

  it.each([
    [{ username: "ab", password: "password123" }],
    [{ username: "bad name!", password: "password123" }],
    [{ username: "johnny", password: "short" }],
    [{}],
  ])("rejects invalid credentials %j", async (body) => {
    expect((await request(app).post("/api/auth/register").send(body)).status).toBe(400);
  });

  it("rejects a wrong password and an unknown user the same way", async () => {
    await signUp("johnny");
    const wrong = await request(app).post("/api/auth/login").send({ username: "johnny", password: "nope-nope-1" });
    const unknown = await request(app).post("/api/auth/login").send({ username: "ghost", password: "password123" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  it("rejects missing and invalid tokens", async () => {
    expect((await request(app).get("/api/auth/me")).status).toBe(401);
    expect((await request(app).get("/api/auth/me").set(auth("garbage"))).status).toBe(401);
  });
});

describe("movies API", () => {
  it("requires authentication to create", async () => {
    const res = await request(app).post("/api/movies").send(validReview);
    expect(res.status).toBe(401);
  });

  it("creates a review owned by the signed-in user with name taken from the account", async () => {
    const { token, user } = await signUp("Johnny");
    const res = await request(app)
      .post("/api/movies")
      .set(auth(token))
      .send({ ...validReview, name: "Spoofed", genres: ["Sci-Fi", "sci-fi", " Thriller "], tmdbId: 27205, posterPath: "/abc.jpg", releaseYear: 2010 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      ...validReview,
      name: "Johnny",
      owner: user.id,
      genres: ["sci-fi", "thriller"],
      tmdbId: 27205,
      posterPath: "/abc.jpg",
      releaseYear: 2010,
    });
  });

  it("converts a string rating and trims text", async () => {
    const { token } = await signUp();
    const res = await request(app)
      .post("/api/movies")
      .set(auth(token))
      .send({ ...validReview, title: "  Padded  ", rating: "7" });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe("Padded");
    expect(res.body.rating).toBe(7);
  });

  it.each([
    [{ rating: 0 }],
    [{ rating: 11 }],
    [{ rating: "abc" }],
    [{ rating: "" }],
    [{ genres: "drama" }],
    [{ genres: ["a", "b", "c", "d", "e", "f"] }],
    [{ posterPath: "https://evil.example/x.jpg" }],
    [{ tmdbId: "12" }],
  ])("rejects invalid review %j with 400", async (override) => {
    const { token } = await signUp();
    const res = await request(app)
      .post("/api/movies")
      .set(auth(token))
      .send({ ...validReview, ...override });
    expect(res.status).toBe(400);
  });

  it("rejects missing fields with 400", async () => {
    const { token } = await signUp();
    const res = await request(app).post("/api/movies").set(auth(token)).send({ title: "Only title" });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(1);
  });

  it("returns 400 for an invalid id and 404 for an unknown id", async () => {
    expect((await request(app).get("/api/movies/not-an-id")).status).toBe(400);
    const unknown = new mongoose.Types.ObjectId().toString();
    expect((await request(app).get(`/api/movies/${unknown}`)).status).toBe(404);
  });

  it("lets the owner update only the provided fields", async () => {
    const { token } = await signUp("Johnny");
    const review = await createReview(token);
    const res = await request(app)
      .put(`/api/movies/${review._id}`)
      .set(auth(token))
      .send({ rating: 4, name: "Someone else", genres: ["Drama"] });
    expect(res.status).toBe(200);

    const updated = await Movie.findById(review._id);
    expect(updated.rating).toBe(4);
    expect(updated.genres).toEqual(["drama"]);
    expect(updated.title).toBe(validReview.title);
    expect(updated.name).toBe("Johnny");
  });

  it("rejects an empty update", async () => {
    const { token } = await signUp();
    const review = await createReview(token);
    const res = await request(app).put(`/api/movies/${review._id}`).set(auth(token)).send({});
    expect(res.status).toBe(400);
  });

  it("only lets the owner update or delete a review", async () => {
    const owner = await signUp("owner");
    const other = await signUp("other");
    const review = await createReview(owner.token);

    expect((await request(app).put(`/api/movies/${review._id}`).send({ rating: 1 })).status).toBe(401);
    expect((await request(app).put(`/api/movies/${review._id}`).set(auth(other.token)).send({ rating: 1 })).status).toBe(403);
    expect((await request(app).delete(`/api/movies/${review._id}`).set(auth(other.token))).status).toBe(403);
    expect((await Movie.findById(review._id)).rating).toBe(9);

    expect((await request(app).delete(`/api/movies/${review._id}`).set(auth(owner.token))).status).toBe(200);
    expect((await request(app).delete(`/api/movies/${review._id}`).set(auth(owner.token))).status).toBe(404);
  });

  it("does not let anyone change a legacy review without an owner", async () => {
    const { token } = await signUp();
    const legacy = await Movie.create({ ...validReview, name: "Old reviewer" });
    expect((await request(app).put(`/api/movies/${legacy._id}`).set(auth(token)).send({ rating: 1 })).status).toBe(403);
    expect((await request(app).delete(`/api/movies/${legacy._id}`).set(auth(token))).status).toBe(403);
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

describe("listing, search, sort and pagination", () => {
  beforeEach(async () => {
    const { token } = await signUp("alice");
    const bob = await signUp("bob");
    await createReview(token, { title: "Alien", rating: 9, genres: ["horror", "sci-fi"] });
    await createReview(token, { title: "Amelie", rating: 7, genres: ["comedy"] });
    await createReview(bob.token, { title: "Heat", rating: 5, genres: ["crime"] });
    await createReview(bob.token, { title: "Alien 3 (1992)", rating: 3, genres: ["horror"] });
  });

  const list = (query = "") => request(app).get(`/api/movies${query}`);

  it("returns a paginated envelope, newest first by default", async () => {
    const { body } = await list("?limit=3");
    expect(body).toMatchObject({ page: 1, limit: 3, total: 4, totalPages: 2 });
    expect(body.items.map((m) => m.title)).toEqual(["Alien 3 (1992)", "Heat", "Amelie"]);

    const page2 = await list("?limit=3&page=2");
    expect(page2.body.items.map((m) => m.title)).toEqual(["Alien"]);
  });

  it("sorts by date and rating", async () => {
    expect((await list("?sort=oldest")).body.items[0].title).toBe("Alien");
    expect((await list("?sort=rating_desc")).body.items.map((m) => m.rating)).toEqual([9, 7, 5, 3]);
    expect((await list("?sort=rating_asc")).body.items.map((m) => m.rating)).toEqual([3, 5, 7, 9]);
  });

  it("searches by title or reviewer, case-insensitively", async () => {
    expect((await list("?q=alien")).body.total).toBe(2);
    expect((await list("?q=BOB")).body.total).toBe(2);
  });

  it("treats the search text literally rather than as a regex", async () => {
    expect((await list("?q=(1992)")).body.total).toBe(1);
    expect((await list("?q=.*")).body.total).toBe(0);
  });

  it("filters by genre and minimum rating, and combines filters", async () => {
    expect((await list("?genre=Horror")).body.total).toBe(2);
    expect((await list("?minRating=7")).body.total).toBe(2);
    expect((await list("?genre=horror&minRating=5")).body.total).toBe(1);
  });

  it.each(["?sort=hacked", "?page=0", "?page=x", "?limit=1000", "?minRating=11", "?q=a&q=b"])(
    "rejects invalid query %s",
    async (query) => {
      expect((await list(query)).status).toBe(400);
    },
  );

  it("returns an empty page when nothing matches", async () => {
    const { body } = await list("?q=zzz");
    expect(body).toMatchObject({ items: [], total: 0, totalPages: 1 });
  });
});

describe("stats", () => {
  it("returns zeroes when there are no reviews", async () => {
    const { body } = await request(app).get("/api/movies/stats");
    expect(body).toEqual({ total: 0, averageRating: null, distribution: Array(10).fill(0), topGenres: [] });
  });

  it("aggregates average, rating distribution and top genres", async () => {
    const { token } = await signUp();
    await createReview(token, { rating: 8, genres: ["drama", "crime"] });
    await createReview(token, { rating: 8, genres: ["drama"] });
    await createReview(token, { rating: 5, genres: [] });

    const { body } = await request(app).get("/api/movies/stats");
    expect(body.total).toBe(3);
    expect(body.averageRating).toBe(7);
    expect(body.distribution[7]).toBe(2);
    expect(body.distribution[4]).toBe(1);
    expect(body.topGenres).toEqual([
      { genre: "drama", count: 2 },
      { genre: "crime", count: 1 },
    ]);
  });
});

describe("TMDB lookup", () => {
  const originalKey = process.env.TMDB_API_KEY;

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalKey === undefined) delete process.env.TMDB_API_KEY;
    else process.env.TMDB_API_KEY = originalKey;
  });

  it("requires authentication", async () => {
    expect((await request(app).get("/api/tmdb/search?query=alien")).status).toBe(401);
  });

  it("returns 503 when no API key is configured", async () => {
    delete process.env.TMDB_API_KEY;
    const { token } = await signUp();
    expect((await request(app).get("/api/tmdb/search?query=alien").set(auth(token))).status).toBe(503);
  });

  it("rejects an empty query", async () => {
    process.env.TMDB_API_KEY = "k".repeat(32);
    const { token } = await signUp();
    expect((await request(app).get("/api/tmdb/search?query=").set(auth(token))).status).toBe(400);
  });

  it("maps TMDB results and sends the v3 key as a query parameter", async () => {
    process.env.TMDB_API_KEY = "k".repeat(32);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          { id: 348, title: "Alien", overview: "In space...", poster_path: "/a.jpg", release_date: "1979-05-25", popularity: 1 },
          { id: 1, title: "No poster", overview: null, poster_path: null, release_date: "" },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { token } = await signUp();
    const res = await request(app).get("/api/tmdb/search?query=alien").set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { tmdbId: 348, title: "Alien", overview: "In space...", posterPath: "/a.jpg", releaseYear: 1979 },
      { tmdbId: 1, title: "No poster", overview: "", posterPath: null, releaseYear: null },
    ]);
    const url = fetchMock.mock.calls[0][0];
    expect(url.searchParams.get("api_key")).toBe("k".repeat(32));
    expect(url.searchParams.get("query")).toBe("alien");
  });

  it("returns 502 when TMDB fails", async () => {
    process.env.TMDB_API_KEY = "k".repeat(32);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    const { token } = await signUp();
    expect((await request(app).get("/api/tmdb/search?query=alien").set(auth(token))).status).toBe(502);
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
