import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  generateRent,
  listRent,
  getRentRecord,
  getSummary,
} from "../controllers/rent.controller.js";
import { getRentPayments } from "../controllers/payment.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  generateRentSchema,
  listRentSchema,
  rentIdParamSchema,
  rentSummarySchema,
} from "../validators/rent.validators.js";

const router = Router();

// All rent management operations require authenticated OWNER access
router.use(authenticate, requireRole(UserRole.OWNER));

// POST /api/rent/generate - Trigger monthly rent generation for eligible members
router.post(
  "/generate",
  validateRequest({ body: generateRentSchema }),
  generateRent
);

// GET /api/rent/summary - Get rent collection, pending, and overdue metrics
router.get(
  "/summary",
  validateRequest({ query: rentSummarySchema }),
  getSummary
);

// GET /api/rent - List rent records with pagination and filters
router.get(
  "/",
  validateRequest({ query: listRentSchema }),
  listRent
);

// GET /api/rent/:rentId/payments - Chronological payment history for this rent record
router.get(
  "/:rentId/payments",
  validateRequest({ params: rentIdParamSchema, paramStatusCode: 404 }),
  getRentPayments
);

// GET /api/rent/:rentId - Retrieve a single rent record by ID
router.get(
  "/:rentId",
  validateRequest({ params: rentIdParamSchema, paramStatusCode: 404 }),
  getRentRecord
);

export default router;
