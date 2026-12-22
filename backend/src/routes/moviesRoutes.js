import express from "express";
import {
  createAMovie,
  deleteAMovie,
  getAllMovies,
  getMovieById,
  getStats,
  updateMovie,
} from "../controllers/moviesController.js";
import { requireAuth } from "../middleware/auth.js";
import {
  validateCreate,
  validateListQuery,
  validateObjectId,
  validateUpdate,
} from "../middleware/validate.js";

const router = express.Router();

router.get("/", validateListQuery, getAllMovies);

// must be declared before "/:id"
router.get("/stats", getStats);

router.get("/:id", validateObjectId, getMovieById);

router.post("/", requireAuth, validateCreate, createAMovie);

router.put("/:id", requireAuth, validateObjectId, validateUpdate, updateMovie);

router.delete("/:id", requireAuth, validateObjectId, deleteAMovie);

export default router;
