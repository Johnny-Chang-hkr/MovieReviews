import mongoose from "mongoose";

export const LIMITS = {
  title: 150,
  description: 2000,
  name: 80,
  opinion: 5000,
};

const TEXT_FIELDS = ["title", "description", "name", "opinion"];

function validateFields(body, fields, { partial }) {
  const errors = [];
  const data = {};

  for (const field of fields) {
    const value = body?.[field];

    if (value === undefined) {
      if (!partial) errors.push(`${field} is required`);
      continue;
    }

    if (field === "rating") {
      const rating = typeof value === "string" && value.trim() === "" ? NaN : Number(value);
      if (!Number.isFinite(rating) || rating < 1 || rating > 10) {
        errors.push("rating must be a number between 1 and 10");
      } else {
        data.rating = rating;
      }
      continue;
    }

    if (typeof value !== "string" || !value.trim()) {
      errors.push(`${field} must be a non-empty string`);
    } else if (value.trim().length > LIMITS[field]) {
      errors.push(`${field} must be at most ${LIMITS[field]} characters`);
    } else {
      data[field] = value.trim();
    }
  }

  return { errors, data };
}

function respond(res, next, req, { errors, data }) {
  if (errors.length) {
    return res.status(400).json({ message: "Validation failed", errors });
  }
  req.validated = data;
  next();
}

export const validateCreate = (req, res, next) =>
  respond(res, next, req, validateFields(req.body, [...TEXT_FIELDS, "rating"], { partial: false }));

// the reviewer name is fixed once a review is created
export const validateUpdate = (req, res, next) => {
  const result = validateFields(req.body, ["title", "description", "rating", "opinion"], {
    partial: true,
  });
  if (!result.errors.length && Object.keys(result.data).length === 0) {
    result.errors.push("at least one field to update is required");
  }
  respond(res, next, req, result);
};

export const validateObjectId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid movie id" });
  }
  next();
};
