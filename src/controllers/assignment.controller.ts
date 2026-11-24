import { Request, Response, NextFunction } from "express";
import {
  allocateBed,
  getAssignmentById,
  reassignBed,
  moveOutMember,
} from "../services/assignment.service.js";
import { sendSuccess } from "../utils/response.js";

export async function createAssignment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const assignment = await allocateBed(req.body);
    sendSuccess(res, { assignment }, "Bed allocated successfully", 201);
  } catch (error) {
    next(error);
  }
}

export async function getAssignment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const assignmentId = Number(req.params.assignmentId);
    const assignment = await getAssignmentById(assignmentId);
    sendSuccess(res, { assignment }, "Assignment details retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function reassign(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const assignmentId = Number(req.params.assignmentId);
    const result = await reassignBed(assignmentId, req.body);
    sendSuccess(res, result, "Bed reassigned successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function moveOut(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const assignmentId = Number(req.params.assignmentId);
    const result = await moveOutMember(assignmentId, req.body);
    sendSuccess(res, result, "Member move-out processed successfully", 200);
  } catch (error) {
    next(error);
  }
}
