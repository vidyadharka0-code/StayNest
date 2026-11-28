import { Router } from "express";
import {
  createAnnouncementHandler,
  listAnnouncementsHandler,
  getAnnouncementFeedHandler,
  getAnnouncementByIdHandler,
  updateAnnouncementHandler,
  updateAnnouncementStatusHandler,
  archiveAnnouncementHandler,
  restoreAnnouncementHandler,
  deleteAnnouncementHandler,
} from "../controllers/announcement.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";
import { UserRole } from "@prisma/client";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  updateAnnouncementStatusSchema,
  listAnnouncementsSchema,
  announcementIdParamSchema,
} from "../validators/announcement.validators.js";

const router = Router();

// All announcement endpoints require authenticated user access
router.use(authenticate);

// Member announcement feed (authenticated users: Owner, Manager, Staff, Member)
router.get("/feed", getAnnouncementFeedHandler);

// Owner list with search, filters, pagination, and summary metrics
router.get(
  "/",
  requireRole(UserRole.OWNER),
  validateRequest({ query: listAnnouncementsSchema }),
  listAnnouncementsHandler
);

// Get single announcement details
router.get(
  "/:id",
  validateRequest({ params: announcementIdParamSchema, paramStatusCode: 404 }),
  getAnnouncementByIdHandler
);

// Create announcement (Owner only)
router.post(
  "/",
  requireRole(UserRole.OWNER),
  validateRequest({ body: createAnnouncementSchema }),
  createAnnouncementHandler
);

// Update announcement (Owner only)
router.patch(
  "/:id",
  requireRole(UserRole.OWNER),
  validateRequest({
    params: announcementIdParamSchema,
    body: updateAnnouncementSchema,
    paramStatusCode: 404,
  }),
  updateAnnouncementHandler
);

// Deactivate or reactivate announcement (Owner only)
router.patch(
  "/:id/status",
  requireRole(UserRole.OWNER),
  validateRequest({
    params: announcementIdParamSchema,
    body: updateAnnouncementStatusSchema,
    paramStatusCode: 404,
  }),
  updateAnnouncementStatusHandler
);

// Archive announcement (Owner only)
router.patch(
  "/:id/archive",
  requireRole(UserRole.OWNER),
  validateRequest({ params: announcementIdParamSchema, paramStatusCode: 404 }),
  archiveAnnouncementHandler
);

// Restore archived announcement (Owner only)
router.patch(
  "/:id/restore",
  requireRole(UserRole.OWNER),
  validateRequest({ params: announcementIdParamSchema, paramStatusCode: 404 }),
  restoreAnnouncementHandler
);

// Delete announcement (Owner only: soft-archives published announcements to preserve audit history)
router.delete(
  "/:id",
  requireRole(UserRole.OWNER),
  validateRequest({ params: announcementIdParamSchema, paramStatusCode: 404 }),
  deleteAnnouncementHandler
);

export default router;
