import { z } from "zod";
import { PaymentMethod } from "@prisma/client";

const idempotencyKeyRegex = /^[a-zA-Z0-9_\-\:]{8,100}$/;

export const recordPaymentSchema = z
  .object({
    rentRecordId: z.coerce
      .number({ required_error: "rentRecordId is required" })
      .int("rentRecordId must be an integer")
      .positive("rentRecordId must be a positive integer"),
    amount: z.coerce
      .number({ required_error: "amount is required" })
      .positive("Payment amount must be greater than 0")
      .refine((val) => {
        const str = val.toString();
        const decPart = str.split(".")[1];
        return !decPart || decPart.length <= 2;
      }, "Payment amount cannot have more than 2 decimal places"),
    paymentMethod: z.nativeEnum(PaymentMethod, {
      errorMap: () => ({ message: "Invalid payment method" }),
    }),
    transactionReference: z
      .string()
      .trim()
      .max(100, "Transaction reference cannot exceed 100 characters")
      .optional()
      .nullable(),
    paymentDate: z
      .string()
      .trim()
      .refine((val) => !isNaN(Date.parse(val)), "Invalid payment date format")
      .optional()
      .nullable(),
    notes: z
      .string()
      .trim()
      .max(500, "Notes cannot exceed 500 characters")
      .optional()
      .nullable(),
  })
  .refine(
    (data) => {
      // CASH does not require transaction reference, but other electronic methods allow/recommend it
      return true;
    },
    { message: "Invalid payment details" }
  );

export const reversePaymentSchema = z.object({
  reason: z
    .string({ required_error: "Reversal reason is required" })
    .trim()
    .min(3, "Reversal reason must be at least 3 characters")
    .max(255, "Reversal reason cannot exceed 255 characters"),
  notes: z
    .string()
    .trim()
    .max(500, "Notes cannot exceed 500 characters")
    .optional()
    .nullable(),
});

export const listPaymentsSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    paymentMethod: z.nativeEnum(PaymentMethod).optional(),
    startDate: z
      .string()
      .trim()
      .refine((val) => !isNaN(Date.parse(val)), "Invalid startDate format")
      .optional(),
    endDate: z
      .string()
      .trim()
      .refine((val) => !isNaN(Date.parse(val)), "Invalid endDate format")
      .optional(),
    memberId: z.coerce.number().int().positive().optional(),
    rentRecordId: z.coerce.number().int().positive().optional(),
    billingMonth: z.coerce.number().int().min(1).max(12).optional(),
    billingYear: z.coerce.number().int().min(2000).max(2100).optional(),
    transactionReference: z.string().trim().optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.startDate) <= new Date(data.endDate);
      }
      return true;
    },
    {
      message: "startDate must be before or equal to endDate",
      path: ["startDate"],
    }
  );

export const paymentIdParamSchema = z.object({
  paymentId: z.coerce
    .number({ required_error: "paymentId is required" })
    .int("paymentId must be an integer")
    .positive("Invalid payment ID"),
});

export const paymentSummarySchema = z
  .object({
    billingMonth: z.coerce.number().int().min(1).max(12).optional(),
    billingYear: z.coerce.number().int().min(2000).max(2100).optional(),
    startDate: z
      .string()
      .trim()
      .refine((val) => !isNaN(Date.parse(val)), "Invalid startDate format")
      .optional(),
    endDate: z
      .string()
      .trim()
      .refine((val) => !isNaN(Date.parse(val)), "Invalid endDate format")
      .optional(),
    paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.startDate) <= new Date(data.endDate);
      }
      return true;
    },
    {
      message: "startDate must be before or equal to endDate",
      path: ["startDate"],
    }
  );

export function validateIdempotencyKey(key?: string | null): string | null {
  if (!key) return null;
  const trimmed = key.trim();
  if (!idempotencyKeyRegex.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type ReversePaymentInput = z.infer<typeof reversePaymentSchema>;
export type ListPaymentsParams = z.infer<typeof listPaymentsSchema>;
export type PaymentSummaryParams = z.infer<typeof paymentSummarySchema>;
