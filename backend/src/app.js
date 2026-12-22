import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "path";
import authRoutes from "./routes/authRoutes.js";
import moviesRoutes from "./routes/moviesRoutes.js";
import { searchTmdb } from "./controllers/tmdbController.js";
import { requireAuth } from "./middleware/auth.js";
import rateLimiter from "./middleware/rateLimiter.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();
  const isProduction = process.env.NODE_ENV === "production";
  const __dirname = path.resolve();

  // required so req.ip is the real client IP behind a proxy (Render, Heroku, ...)
  app.set("trust proxy", 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          "img-src": ["'self'", "data:", "https://image.tmdb.org"], // movie posters
        },
      },
    }),
  );
  app.use(express.json({ limit: "10kb" }));

  if (!isProduction) {
    const origins = (process.env.CORS_ORIGIN || "http://localhost:5173").split(",");
    app.use(cors({ origin: origins })); // before the rate limiter
  }

  app.get("/health", (req, res) => res.status(200).json({ status: "ok" }));

  app.use("/api", rateLimiter);
  app.use("/api/auth", authRoutes);
  app.use("/api/movies", moviesRoutes);
  app.get("/api/tmdb/search", requireAuth, searchTmdb);
  app.use("/api", notFound);

  if (isProduction) {
    app.use(express.static(path.join(__dirname, "../frontend/dist")));

    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "../frontend", "dist", "index.html"));
    });
  }

  app.use(errorHandler);

  return app;
}
