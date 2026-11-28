import { Router } from "express";
import {
  getMemberDashboardHandler,
  getMemberProfileHandler,
  getMemberRentRecordsHandler,
  getMemberPaymentsHandler,
  getMemberReceiptPdfHandler,
  getMemberComplaintsHandler,
  getMemberComplaintByIdHandler,
  createMemberComplaintHandler,
} from "../controllers/memberPortal.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";
import { UserRole } from "@prisma/client";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  createMemberComplaintSchema,
  memberRentQuerySchema,
  memberPaymentQuerySchema,
  memberComplaintQuerySchema,
  memberIdParamSchema,
} from "../validators/memberPortal.validators.js";

const router = Router();

// Enforce authentication & MEMBER role on all member portal routes
router.use(authenticate);
router.use(requireRole(UserRole.MEMBER));

// Dashboard summary
router.get("/dashboard", getMemberDashboardHandler);

// Profile
router.get("/profile", getMemberProfileHandler);

// Rent records
router.get(
  "/rent",
  validateRequest({ query: memberRentQuerySchema }),
  getMemberRentRecordsHandler
);

// Payments & Receipts
router.get(
  "/payments",
  validateRequest({ query: memberPaymentQuerySchema }),
  getMemberPaymentsHandler
);
router.get(
  "/payments/:id/receipt",
  validateRequest({ params: memberIdParamSchema, paramStatusCode: 404 }),
  getMemberReceiptPdfHandler
);

// Complaints
router.get(
  "/complaints",
  validateRequest({ query: memberComplaintQuerySchema }),
  getMemberComplaintsHandler
);
router.get(
  "/complaints/:id",
  validateRequest({ params: memberIdParamSchema, paramStatusCode: 404 }),
  getMemberComplaintByIdHandler
);
router.post(
  "/complaints",
  validateRequest({ body: createMemberComplaintSchema }),
  createMemberComplaintHandler
);

export default router;
