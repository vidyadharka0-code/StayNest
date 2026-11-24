import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/appError.js";
import { env } from "../config/env.js";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isAllowedOrigin(originHeader: string, reqHost?: string): boolean {
  try {
    const originUrl = new URL(originHeader);
    const originHost = originUrl.host; // e.g. "localhost:3000" or "staynest.com"
    const originHostname = originUrl.hostname; // e.g. "localhost" or "staynest.com"

    // 1. Same-host request (Origin host matches Host header)
    if (reqHost && (originHost === reqHost || originHost === reqHost.toLowerCase())) {
      return true;
    }

    // 2. Local development origins (localhost / 127.0.0.1 on any port)
    if (env.NODE_ENV !== "production") {
      if (originHostname === "localhost" || originHostname === "127.0.0.1") {
        return true;
      }
    }

    // 3. Explicitly configured CORS_ORIGIN list (never allow wildcard for CSRF protection)
    if (env.CORS_ORIGIN && env.CORS_ORIGIN !== "*") {
      const allowedOrigins = env.CORS_ORIGIN.split(",").map((o) => o.trim().toLowerCase());
      const originFull = originUrl.origin.toLowerCase();
      return allowedOrigins.includes(originFull) || allowedOrigins.includes(originHost.toLowerCase());
    }

    return false;
  } catch {
    return false;
  }
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  // Only state-changing methods are susceptible to CSRF
  if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
    return next();
  }

  const originHeader = req.headers.origin;
  const refererHeader = req.headers.referer;

  // 1. Validate Origin header if present (Standard browser behavior for fetch/XHR/CORS)
  if (originHeader) {
    if (!isAllowedOrigin(originHeader, req.headers.host)) {
      return next(
        new AppError(
          "Cross-Origin Request Blocked: Untrusted Origin",
          403,
          { origin: originHeader },
          "CSRF_UNTRUSTED_ORIGIN"
        )
      );
    }
    return next();
  }

  // 2. Fallback to Referer header if Origin is absent
  if (refererHeader) {
    if (!isAllowedOrigin(refererHeader, req.headers.host)) {
      return next(
        new AppError(
          "Cross-Origin Request Blocked: Untrusted Referer",
          403,
          { referer: refererHeader },
          "CSRF_UNTRUSTED_REFERER"
        )
      );
    }
    return next();
  }

  // If neither Origin nor Referer is provided:
  // Direct API tools (curl, mobile apps, Postman) don't send Origin/Referer headers
  // and are not subject to ambient browser cross-site attacks.
  next();
}
