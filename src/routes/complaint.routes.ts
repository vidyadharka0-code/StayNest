import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  getComplaintsList,
  getSummary,
  getComplaint,
  createNewComplaint,
  updateStatus,
  addUpdate,
} from "../controllers/complaint.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  createComplaintSchema,
  updateComplaintStatusSchema,
  addComplaintUpdateSchema,
  listComplaintsSchema,
  complaintIdParamSchema,
} from "../validators/complaint.validators.js";

const router = Router();

// All complaint routes require authenticated OWNER access
router.use(authenticate, requireRole(UserRole.OWNER));

// GET /api/complaints - List complaints with filters and pagination
router.get(
  "/",
  validateRequest({ query: listComplaintsSchema }),
  getComplaintsList
);

// GET /api/complaints/summary - Aggregate counts by status and priority
router.get("/summary", getSummary);

// GET /api/complaints/:id - Retrieve full complaint details and history
router.get(
  "/:id",
  validateRequest({ params: complaintIdParamSchema, paramStatusCode: 404 }),
  getComplaint
);

// POST /api/complaints - Register a new complaint ticket
router.post(
  "/",
  validateRequest({ body: createComplaintSchema }),
  createNewComplaint
);

// PATCH /api/complaints/:id/status - Update complaint status with transition log
router.patch(
  "/:id/status",
  validateRequest({
    params: complaintIdParamSchema,
    body: updateComplaintStatusSchema,
    paramStatusCode: 404,
  }),
  updateStatus
);

// POST /api/complaints/:id/updates - Add an investigation note or update comment
router.post(
  "/:id/updates",
  validateRequest({
    params: complaintIdParamSchema,
    body: addComplaintUpdateSchema,
    paramStatusCode: 404,
  }),
  addUpdate
);

export default router;
