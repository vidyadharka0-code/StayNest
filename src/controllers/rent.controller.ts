import { Request, Response, NextFunction } from "express";
import {
  generateMonthlyRent,
  listRentRecords,
  getRentRecordById,
  getRentSummary,
} from "../services/rent.service.js";
import { sendSuccess } from "../utils/response.js";

export async function generateRent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await generateMonthlyRent(req.body);
    sendSuccess(res, result, "Monthly rent generation completed", 200);
  } catch (error) {
    next(error);
  }
}

export async function listRent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await listRentRecords(req.query as any);
    sendSuccess(res, result, "Rent records retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getRentRecord(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rentId = Number(req.params.rentId);
    const result = await getRentRecordById(rentId);
    sendSuccess(res, { rentRecord: result }, "Rent record retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await getRentSummary(req.query as any);
    sendSuccess(res, result, "Rent summary retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}
