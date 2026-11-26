import { Router } from "express";
import {
  getNotificationsList,
  markAsRead,
  markAllAsRead,
} from "../controllers/notification.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  listNotificationsSchema,
  notificationIdParamSchema,
} from "../validators/notification.validators.js";

const router = Router();

// All notification endpoints require authenticated user access
router.use(authenticate);

// GET /api/notifications - List notifications for authenticated user
router.get(
  "/",
  validateRequest({ query: listNotificationsSchema }),
  getNotificationsList
);

// PATCH /api/notifications/:id/read - Mark a notification as read
router.patch(
  "/:id/read",
  validateRequest({ params: notificationIdParamSchema, paramStatusCode: 404 }),
  markAsRead
);

// POST /api/notifications/read-all - Mark all notifications as read
router.post("/read-all", markAllAsRead);

export default router;
