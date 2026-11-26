import { Request, Response, NextFunction } from "express";
import {
  listUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../services/notification.service.js";
import { sendSuccess } from "../utils/response.js";

export async function getNotificationsList(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const result = await listUserNotifications(userId, req.query as any);
    sendSuccess(res, result, "Notifications retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function markAsRead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const notificationId = Number(req.params.id);
    const userId = req.user!.id;
    const result = await markNotificationAsRead(notificationId, userId);
    sendSuccess(res, result, "Notification marked as read", 200);
  } catch (error) {
    next(error);
  }
}

export async function markAllAsRead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const result = await markAllNotificationsAsRead(userId);
    sendSuccess(res, result, "All notifications marked as read", 200);
  } catch (error) {
    next(error);
  }
}
