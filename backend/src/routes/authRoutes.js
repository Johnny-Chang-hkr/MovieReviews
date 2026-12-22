import express from "express";
import { login, me, register } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { validateCredentials } from "../middleware/validate.js";

const router = express.Router();

router.post("/register", validateCredentials, register);
router.post("/login", validateCredentials, login);
router.get("/me", requireAuth, me);

export default router;
