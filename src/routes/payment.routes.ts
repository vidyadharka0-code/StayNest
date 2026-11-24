import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  createPayment,
  cancelPayment,
  getPaymentsList,
  getPayment,
  getPaymentsSummary,
  downloadReceipt,
} from "../controllers/payment.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  recordPaymentSchema,
  reversePaymentSchema,
  listPaymentsSchema,
  paymentIdParamSchema,
  paymentSummarySchema,
} from "../validators/payment.validators.js";

const router = Router();

// All payment management operations require authenticated OWNER access
router.use(authenticate, requireRole(UserRole.OWNER));

// POST /api/payments - Record a full or partial rent payment
router.post(
  "/",
  validateRequest({ body: recordPaymentSchema }),
  createPayment
);

// GET /api/payments/summary - Aggregate collections by method, date, and overall
router.get(
  "/summary",
  validateRequest({ query: paymentSummarySchema }),
  getPaymentsSummary
);

// GET /api/payments - List payments with filters and pagination
router.get(
  "/",
  validateRequest({ query: listPaymentsSchema }),
  getPaymentsList
);

// GET /api/payments/:paymentId - Retrieve payment details
router.get(
  "/:paymentId",
  validateRequest({ params: paymentIdParamSchema, paramStatusCode: 404 }),
  getPayment
);

// POST /api/payments/:paymentId/reverse - Reverse a recorded payment
router.post(
  "/:paymentId/reverse",
  validateRequest({
    params: paymentIdParamSchema,
    body: reversePaymentSchema,
    paramStatusCode: 404,
  }),
  cancelPayment
);

// GET /api/payments/:paymentId/receipt - Download official PDF receipt
router.get(
  "/:paymentId/receipt",
  validateRequest({ params: paymentIdParamSchema, paramStatusCode: 404 }),
  downloadReceipt
);

export default router;
