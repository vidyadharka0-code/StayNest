import rateLimit from "express-rate-limit";
import { sendError } from "../utils/response.js";
import { env } from "../config/env.js";

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 failed attempts per window
  skipSuccessfulRequests: true, // Only failed attempts count toward the limit
  skip: () => env.NODE_ENV === "test" || process.env.DISABLE_RATE_LIMIT === "true",
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    sendError(
      res,
      "Too many failed login attempts. Please try again after 15 minutes.",
      429,
      undefined,
      "TOO_MANY_REQUESTS"
    );
  },
});
