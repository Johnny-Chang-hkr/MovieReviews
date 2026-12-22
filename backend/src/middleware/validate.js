import mongoose from "mongoose";

export const LIMITS = {
  title: 150,
  description: 2000,
  name: 80,
  opinion: 5000,
  genre: 30,
  maxGenres: 5,
  query: 100,
};

export const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  rating_desc: { rating: -1, createdAt: -1, _id: -1 },
  rating_asc: { rating: 1, createdAt: -1, _id: -1 },
};

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;
const POSTER_PATH_PATTERN = /^\/[\w-]+\.(jpg|jpeg|png|webp)$/i;

function validateText(field, value, errors, data) {
  if (typeof value !== "string" || !value.trim()) {
    errors.push(`${field} must be a non-empty string`);
  } else if (value.trim().length > LIMITS[field]) {
    errors.push(`${field} must be at most ${LIMITS[field]} characters`);
  } else {
    data[field] = value.trim();
  }
}

function validateRating(value, errors, data) {
  const rating = typeof value === "string" && value.trim() === "" ? NaN : Number(value);
  if (!Number.isFinite(rating) || rating < 1 || rating > 10) {
    errors.push("rating must be a number between 1 and 10");
  } else {
    data.rating = rating;
  }
}

function validateGenres(value, errors, data) {
  if (!Array.isArray(value)) {
    errors.push("genres must be an array of strings");
    return;
  }
  const genres = [];
  for (const item of value) {
    const genre = typeof item === "string" ? item.trim().toLowerCase() : "";
    if (!genre || genre.length > LIMITS.genre) {
      errors.push(`each genre must be 1-${LIMITS.genre} characters`);
      return;
    }
    if (!genres.includes(genre)) genres.push(genre);
  }
  if (genres.length > LIMITS.maxGenres) {
    errors.push(`at most ${LIMITS.maxGenres} genres are allowed`);
    return;
  }
  data.genres = genres;
}

function validateTmdbFields(body, errors, data) {
  if (body.tmdbId !== undefined && body.tmdbId !== null) {
    if (!Number.isInteger(body.tmdbId) || body.tmdbId < 1) errors.push("tmdbId must be a positive integer");
    else data.tmdbId = body.tmdbId;
  }
  if (body.posterPath !== undefined && body.posterPath !== null) {
    if (typeof body.posterPath !== "string" || !POSTER_PATH_PATTERN.test(body.posterPath)) {
      errors.push("posterPath is invalid");
    } else {
      data.posterPath = body.posterPath;
    }
  }
  if (body.releaseYear !== undefined && body.releaseYear !== null) {
    if (!Number.isInteger(body.releaseYear) || body.releaseYear < 1888 || body.releaseYear > 2100) {
      errors.push("releaseYear is invalid");
    } else {
      data.releaseYear = body.releaseYear;
    }
  }
}

function respond(req, res, next, errors, data) {
  if (errors.length) {
    return res.status(400).json({ message: "Validation failed", errors });
  }
  req.validated = data;
  next();
}

export const validateCreate = (req, res, next) => {
  const body = req.body ?? {};
  const errors = [];
  const data = {};

  for (const field of ["title", "description", "opinion"]) {
    if (body[field] === undefined) errors.push(`${field} is required`);
    else validateText(field, body[field], errors, data);
  }
  if (body.rating === undefined) errors.push("rating is required");
  else validateRating(body.rating, errors, data);

  if (body.genres !== undefined) validateGenres(body.genres, errors, data);
  validateTmdbFields(body, errors, data);

  respond(req, res, next, errors, data);
};

// the reviewer, owner and poster are fixed once a review is created
export const validateUpdate = (req, res, next) => {
  const body = req.body ?? {};
  const errors = [];
  const data = {};

  for (const field of ["title", "description", "opinion"]) {
    if (body[field] !== undefined) validateText(field, body[field], errors, data);
  }
  if (body.rating !== undefined) validateRating(body.rating, errors, data);
  if (body.genres !== undefined) validateGenres(body.genres, errors, data);

  if (!errors.length && Object.keys(data).length === 0) {
    errors.push("at least one field to update is required");
  }
  respond(req, res, next, errors, data);
};

export const validateCredentials = (req, res, next) => {
  const { username, password } = req.body ?? {};
  const errors = [];

  if (typeof username !== "string" || !USERNAME_PATTERN.test(username.trim())) {
    errors.push("username must be 3-30 characters: letters, numbers or underscores");
  }
  // bcrypt only uses the first 72 bytes
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    errors.push("password must be 8-72 characters");
  }

  respond(req, res, next, errors, { username: username?.trim(), password });
};

export const validateObjectId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid movie id" });
  }
  next();
};

export const validateListQuery = (req, res, next) => {
  const { q, sort = "newest", genre, minRating, page = "1", limit = "12" } = req.query;
  const errors = [];
  const query = {};

  for (const [name, value] of Object.entries({ q, sort, genre, minRating, page, limit })) {
    if (value !== undefined && typeof value !== "string") errors.push(`${name} must be a single value`);
  }

  if (!errors.length) {
    if (q?.trim()) {
      if (q.trim().length > LIMITS.query) errors.push(`q must be at most ${LIMITS.query} characters`);
      else query.q = q.trim();
    }
    if (!Object.hasOwn(SORTS, sort)) errors.push(`sort must be one of: ${Object.keys(SORTS).join(", ")}`);
    else query.sort = sort;

    if (genre?.trim()) query.genre = genre.trim().toLowerCase();

    if (minRating !== undefined && minRating !== "") {
      const value = Number(minRating);
      if (!Number.isFinite(value) || value < 1 || value > 10) errors.push("minRating must be between 1 and 10");
      else query.minRating = value;
    }

    const pageNumber = Number(page);
    if (!Number.isInteger(pageNumber) || pageNumber < 1) errors.push("page must be a positive integer");
    else query.page = pageNumber;

    const limitNumber = Number(limit);
    if (!Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 50) {
      errors.push("limit must be an integer between 1 and 50");
    } else {
      query.limit = limitNumber;
    }
  }

  if (errors.length) return res.status(400).json({ message: "Validation failed", errors });
  req.listQuery = query;
  next();
};
