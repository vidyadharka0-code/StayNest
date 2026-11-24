import { Request, Response, NextFunction } from "express";
import { getDashboardSummary } from "../services/dashboard.service.js";
import { sendSuccess } from "../utils/response.js";

export async function getSummary(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const summary = await getDashboardSummary();
    sendSuccess(res, summary, "Dashboard summary retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}
