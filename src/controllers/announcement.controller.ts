import { Request, Response, NextFunction } from "express";
import {
  createAnnouncement,
  listAnnouncements,
  getAnnouncementFeed,
  getAnnouncementById,
  updateAnnouncement,
  updateAnnouncementStatus,
  deleteAnnouncement,
} from "../services/announcement.service.js";
import { sendSuccess } from "../utils/response.js";

export async function createAnnouncementHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authorUserId = req.user!.id;
    const result = await createAnnouncement(req.body, authorUserId);
    sendSuccess(res, result, "Announcement created successfully", 201);
  } catch (error) {
    next(error);
  }
}

export async function listAnnouncementsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await listAnnouncements(req.query as any);
    sendSuccess(res, result, "Announcements retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getAnnouncementFeedHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getAnnouncementFeed();
    sendSuccess(res, result, "Announcement feed retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getAnnouncementByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const result = await getAnnouncementById(id);
    sendSuccess(res, result, "Announcement retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function updateAnnouncementHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const result = await updateAnnouncement(id, req.body);
    sendSuccess(res, result, "Announcement updated successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function updateAnnouncementStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    const { isActive } = req.body;
    const result = await updateAnnouncementStatus(id, isActive);
    sendSuccess(
      res,
      result,
      isActive ? "Announcement activated successfully" : "Announcement deactivated successfully",
      200
    );
  } catch (error) {
    next(error);
  }
}

export async function deleteAnnouncementHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    await deleteAnnouncement(id);
    sendSuccess(res, { id }, "Announcement deleted successfully", 200);
  } catch (error) {
    next(error);
  }
}
