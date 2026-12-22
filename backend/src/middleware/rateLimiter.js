import ratelimit from "../config/upstash.js";

const rateLimiter = async (req, res, next) => {
  try {
    const { success } = await ratelimit.limit(req.ip || "unknown");

    if (!success) {
      return res.status(429).json({
        message: "Too many requests, please try again later",
      });
    }
  } catch (error) {
    // fail open: an Upstash outage should not take the whole API down
    console.error("Rate limit error", error);
  }

  next();
};

export default rateLimiter;
