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
  },
  { timestamps: true }, // createdAt, updatedAt
);

movieSchema.index({ createdAt: -1 });

const Movie = mongoose.model("Movie", movieSchema)

export default Movie
