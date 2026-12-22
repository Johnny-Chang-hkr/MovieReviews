import express from "express";
import {
  createAMovie,
  deleteAMovie,
  getAllMovies,
  getMovieById,
  updateMovie,
} from "../controllers/moviesController.js";
import {
  validateCreate,
  validateObjectId,
  validateUpdate,
} from "../middleware/validate.js";

const router = express.Router();

router.get("/", getAllMovies);

router.get("/:id", validateObjectId, getMovieById);

router.post("/", validateCreate, createAMovie);

router.put("/:id", validateObjectId, validateUpdate, updateMovie);

router.delete("/:id", validateObjectId, deleteAMovie);

export default router;
