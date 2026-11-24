import { Request, Response, NextFunction } from "express";
import { getBedById } from "../services/bed.service.js";
import { sendSuccess } from "../utils/response.js";

export async function getBed(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const bedId = Number(req.params.bedId);
    const bed = await getBedById(bedId);
    sendSuccess(res, { bed }, "Bed details retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}
