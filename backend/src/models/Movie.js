import mongoose from "mongoose";
import { LIMITS } from "../middleware/validate.js";

// 1- create a schema
// 2- model based off of schema

const movieSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: LIMITS.title },
    description: { type: String, required: true, trim: true, maxlength: LIMITS.description },
    rating: { type: Number, required: true, min: 1, max: 10 },
    name: { type: String, required: true, trim: true, maxlength: LIMITS.name },
    opinion: { type: String, required: true, trim: true, maxlength: LIMITS.opinion },
    genres: { type: [String], default: [] },
    tmdbId: { type: Number },
    posterPath: { type: String },
    releaseYear: { type: Number },
    // reviews created before accounts existed have no owner
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  },
  { timestamps: true }, // createdAt, updatedAt
);

movieSchema.index({ createdAt: -1 });
movieSchema.index({ rating: -1 });
movieSchema.index({ genres: 1 });

const Movie = mongoose.model("Movie", movieSchema)

export default Movie
