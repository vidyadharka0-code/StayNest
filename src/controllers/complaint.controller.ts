import { Request, Response, NextFunction } from "express";
import {
  listComplaints,
  getComplaintSummary,
  getComplaintById,
  createComplaint,
  updateComplaintStatus,
  addComplaintUpdate,
} from "../services/complaint.service.js";
import { sendSuccess } from "../utils/response.js";

export async function getComplaintsList(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await listComplaints(req.query as any);
    sendSuccess(res, result, "Complaints retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getSummary(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getComplaintSummary();
    sendSuccess(res, result, "Complaint summary retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getComplaint(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const result = await getComplaintById(id);
    sendSuccess(res, { complaint: result }, "Complaint details retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function createNewComplaint(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authorUserId = req.user!.id;
    const result = await createComplaint(req.body, authorUserId);
    sendSuccess(res, result, "Complaint registered successfully", 201);
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const authorUserId = req.user!.id;
    const result = await updateComplaintStatus(id, req.body, authorUserId);
    sendSuccess(res, result, "Complaint status updated successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function addUpdate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const authorUserId = req.user!.id;
    const result = await addComplaintUpdate(id, req.body, authorUserId);
    sendSuccess(res, result, "Complaint update added successfully", 201);
  } catch (error) {
    next(error);
  }
}
