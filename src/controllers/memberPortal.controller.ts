import { Request, Response, NextFunction } from "express";
import {
  getMemberDashboard,
  getMemberProfile,
  getMemberRentRecords,
  getMemberPayments,
  getMemberReceiptPdf,
  getMemberComplaints,
  getMemberComplaintById,
  createMemberComplaint,
} from "../services/memberPortal.service.js";
import { sendSuccess } from "../utils/response.js";

/**
 * GET /api/member/dashboard
 * Aggregated live metrics for resident dashboard
 */
export async function getMemberDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getMemberDashboard(req.user!);
    sendSuccess(res, result, "Member dashboard retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/member/profile
 * Sanitized profile details with masked KYC
 */
export async function getMemberProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getMemberProfile(req.user!);
    sendSuccess(res, result, "Member profile retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/member/rent
 * Paginated rent ledger for the authenticated member
 */
export async function getMemberRentRecordsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getMemberRentRecords(req.user!, req.query as any);
    sendSuccess(res, result, "Member rent records retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/member/payments
 * Paginated payment history for the authenticated member
 */
export async function getMemberPaymentsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getMemberPayments(req.user!, req.query as any);
    sendSuccess(res, result, "Member payment records retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/member/payments/:id/receipt
 * Official PDF download with strict ownership validation
 */
export async function getMemberReceiptPdfHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const paymentId = Number(req.params.id);
    const { pdfBuffer, filename } = await getMemberReceiptPdf(req.user!, paymentId);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/member/complaints
 * Paginated list of complaints filed by the authenticated member
 */
export async function getMemberComplaintsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getMemberComplaints(req.user!, req.query as any);
    sendSuccess(res, result, "Member complaints retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/member/complaints/:id
 * Full complaint details with lifecycle updates
 */
export async function getMemberComplaintByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const complaintId = Number(req.params.id);
    const result = await getMemberComplaintById(req.user!, complaintId);
    sendSuccess(res, result, "Complaint details retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/member/complaints
 * Submit a new complaint tied to active room
 */
export async function createMemberComplaintHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await createMemberComplaint(req.user!, req.body);
    sendSuccess(res, result, "Complaint submitted successfully", 201);
  } catch (error) {
    next(error);
  }
}
