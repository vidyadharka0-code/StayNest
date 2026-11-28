import { z } from "zod";
import { ComplaintCategory, RentStatus } from "@prisma/client";

/**
 * Validation schema for member submitting a new complaint
 */
export const createMemberComplaintSchema = z.object({
  category: z.nativeEnum(ComplaintCategory, {
    required_error: "Complaint category is required",
    invalid_type_error: "Invalid complaint category",
  }),
  title: z
    .string({ required_error: "Complaint title is required" })
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(150, "Title must not exceed 150 characters"),
  description: z
    .string({ required_error: "Complaint description is required" })
    .trim()
    .min(5, "Description must be at least 5 characters")
    .max(3000, "Description must not exceed 3000 characters"),
});

export const memberRentQuerySchema = z.object({
  billingMonth: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Billing month must be in YYYY-MM format")
    .optional(),
  status: z.nativeEnum(RentStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const memberPaymentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const memberComplaintQuerySchema = z.object({
  status: z.string().optional(),
  category: z.nativeEnum(ComplaintCategory).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const memberIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid ID"),
});

export type CreateMemberComplaintInput = z.infer<typeof createMemberComplaintSchema>;
export type MemberRentQuery = z.infer<typeof memberRentQuerySchema>;
export type MemberPaymentQuery = z.infer<typeof memberPaymentQuerySchema>;
export type MemberComplaintQuery = z.infer<typeof memberComplaintQuerySchema>;
