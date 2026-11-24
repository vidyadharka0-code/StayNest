import { Request, Response, NextFunction } from "express";
import { getRoomById, getRoomBeds } from "../services/room.service.js";
import { sendSuccess } from "../utils/response.js";

export async function getRoom(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const roomId = Number(req.params.roomId);
    const room = await getRoomById(roomId);
    sendSuccess(res, { room }, "Room details retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getBedsByRoom(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const roomId = Number(req.params.roomId);
    const result = await getRoomBeds(roomId);
    sendSuccess(res, result, "Room beds retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}
