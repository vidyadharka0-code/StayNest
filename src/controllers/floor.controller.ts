import { Request, Response, NextFunction } from "express";
import { getAllFloors, getFloorRooms } from "../services/floor.service.js";
import { sendSuccess } from "../utils/response.js";

export async function getFloors(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const floors = await getAllFloors();
    sendSuccess(res, { floors }, "Floors retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getRoomsByFloor(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const floorId = Number(req.params.floorId);
    const result = await getFloorRooms(floorId);
    sendSuccess(res, result, "Floor rooms retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}
