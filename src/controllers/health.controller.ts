import { Request, Response, NextFunction } from "express";
import { getHealthStatus } from "../services/health.service.js";
import { sendSuccess, sendError } from "../utils/response.js";

export async function getHealth(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const health = await getHealthStatus();

    if (health.status === "unhealthy") {
      sendError(res, "Service Unavailable - Database connection failed", 503, health, "DATABASE_DISCONNECTED");
      return;
    }

    sendSuccess(res, health, "StayNest Backend Service is healthy", 200);
  } catch (error) {
    next(error);
  }
}
