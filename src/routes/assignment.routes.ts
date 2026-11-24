import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  createAssignment,
  getAssignment,
  reassign,
  moveOut,
} from "../controllers/assignment.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  createAssignmentSchema,
  reassignBedSchema,
  moveOutSchema,
  assignmentIdParamSchema,
} from "../validators/assignment.validators.js";

const router = Router();

// All assignment operations require authenticated OWNER access
router.use(authenticate, requireRole(UserRole.OWNER));

// POST /api/assignments - Allocate a bed to an active member
router.post(
  "/",
  validateRequest({ body: createAssignmentSchema }),
  createAssignment
);

// GET /api/assignments/:assignmentId - Retrieve assignment details
router.get(
  "/:assignmentId",
  validateRequest({ params: assignmentIdParamSchema, paramStatusCode: 404 }),
  getAssignment
);

// POST /api/assignments/:assignmentId/reassign - Atomically reassign member to a different available bed
router.post(
  "/:assignmentId/reassign",
  validateRequest({
    params: assignmentIdParamSchema,
    body: reassignBedSchema,
    paramStatusCode: 404,
  }),
  reassign
);

// POST /api/assignments/:assignmentId/move-out - Process member move-out and free the bed
router.post(
  "/:assignmentId/move-out",
  validateRequest({
    params: assignmentIdParamSchema,
    body: moveOutSchema,
    paramStatusCode: 404,
  }),
  moveOut
);

export default router;
