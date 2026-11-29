import rateLimit from "express-rate-limit";
import { sendError } from "../utils/response.js";

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15-minute window
  max: 5, // Maximum 5 failed attempts per IP within the window
  skipSuccessfulRequests: true, // Crucial: Successful logins do NOT consume the failed-attempt allowance
  standardHeaders: true, // Draft-6 RateLimit headers: RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset
  legacyHeaders: false,
  validate: {
    keyGeneratorIpFallback: false,
    xForwardedForHeader: false,
  },
  keyGenerator: (req) => {
    // Safe IP resolution avoiding spoofable client headers unless behind an explicit proxy
    return req.ip || req.socket.remoteAddress || "127.0.0.1";
  },
  skip: () => process.env.DISABLE_RATE_LIMIT === "true",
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

export const forgotPasswordRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15-minute window
  max: 5, // Maximum 5 password reset requests per IP in 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    keyGeneratorIpFallback: false,
    xForwardedForHeader: false,
  },
  keyGenerator: (req) => {
    return req.ip || req.socket.remoteAddress || "127.0.0.1";
  },
  skip: () => process.env.DISABLE_RATE_LIMIT === "true",
  handler: (_req, res) => {
    sendError(
      res,
      "Too many password reset requests. Please try again after 15 minutes.",
      429,
      undefined,
      "TOO_MANY_REQUESTS"
    );
  },
});

export const activationRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // Maximum 10 activation attempts per IP
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    keyGeneratorIpFallback: false,
    xForwardedForHeader: false,
  },
  keyGenerator: (req) => {
    return req.ip || req.socket.remoteAddress || "127.0.0.1";
  },
  skip: () => process.env.DISABLE_RATE_LIMIT === "true",
  handler: (_req, res) => {
    sendError(
      res,
      "Too many activation attempts. Please try again after 15 minutes.",
      429,
      undefined,
      "TOO_MANY_REQUESTS"
    );
  },
});
