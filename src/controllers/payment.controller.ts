import { Request, Response, NextFunction } from "express";
import {
  recordPayment,
  reversePayment,
  listPayments,
  getPaymentById,
  getRentPaymentHistory,
  getMemberPaymentHistory,
  getPaymentSummary,
  getPaymentReceiptPdfBuffer,
} from "../services/payment.service.js";
import { sendSuccess } from "../utils/response.js";

export async function createPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const recordedByUserId = req.user!.id;
    const idempotencyHeader = (req.headers["idempotency-key"] || req.headers["Idempotency-Key"]) as string | undefined;

    const result = await recordPayment(req.body, recordedByUserId, idempotencyHeader);

    const statusCode = result.isReplay ? 200 : 201;
    const message = result.isReplay
      ? "Payment retrieved (idempotent replay)"
      : "Payment recorded successfully";

    sendSuccess(res, result.payment, message, statusCode);
  } catch (error) {
    next(error);
  }
}

export async function cancelPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const paymentId = Number(req.params.paymentId);
    const reversedByUserId = req.user!.id;

    const result = await reversePayment(paymentId, req.body, reversedByUserId);
    sendSuccess(res, result, "Payment reversed successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getPaymentsList(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await listPayments(req.query as any);
    sendSuccess(res, result, "Payments retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const paymentId = Number(req.params.paymentId);
    const result = await getPaymentById(paymentId);
    sendSuccess(res, { payment: result }, "Payment details retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getRentPayments(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rentRecordId = Number(req.params.rentId);
    const result = await getRentPaymentHistory(rentRecordId);
    sendSuccess(res, result, "Rent payment history retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getMemberPayments(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const memberId = Number(req.params.memberId);
    const result = await getMemberPaymentHistory(memberId, req.query as any);
    sendSuccess(res, result, "Member payment history retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getPaymentsSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await getPaymentSummary(req.query as any);
    sendSuccess(res, result, "Payment summary retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function downloadReceipt(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const paymentId = Number(req.params.paymentId);
    const { pdfBuffer, filename } = await getPaymentReceiptPdfBuffer(paymentId);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.end(pdfBuffer);
  } catch (error) {
    next(error);
  }
}
