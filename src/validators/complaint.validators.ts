import { z } from "zod";
import { ComplaintCategory, ComplaintPriority, ComplaintStatus } from "@prisma/client";

export const createComplaintSchema = z.object({
  title: z
    .string({ required_error: "Title is required" })
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(150, "Title cannot exceed 150 characters"),
  description: z
    .string({ required_error: "Description is required" })
    .trim()
    .min(5, "Description must be at least 5 characters")
    .max(2000, "Description cannot exceed 2000 characters"),
  category: z.nativeEnum(ComplaintCategory, {
    errorMap: () => ({ message: "Invalid complaint category" }),
  }),
  priority: z
    .nativeEnum(ComplaintPriority, {
      errorMap: () => ({ message: "Invalid complaint priority" }),
    })
    .default(ComplaintPriority.MEDIUM),
  memberId: z.coerce
    .number({ required_error: "memberId is required" })
    .int("memberId must be an integer")
    .positive("memberId must be a positive integer"),
  roomId: z.coerce
    .number({ required_error: "roomId is required" })
    .int("roomId must be an integer")
    .positive("roomId must be a positive integer"),
});

export const updateComplaintStatusSchema = z.object({
  status: z.nativeEnum(ComplaintStatus, {
    errorMap: () => ({ message: "Invalid complaint status" }),
  }),
  comment: z
    .string()
    .trim()
    .min(2, "Comment must be at least 2 characters")
    .max(1000, "Comment cannot exceed 1000 characters")
    .optional(),
});

export const addComplaintUpdateSchema = z.object({
  comment: z
    .string({ required_error: "Comment is required" })
    .trim()
    .min(2, "Comment must be at least 2 characters")
    .max(1000, "Comment cannot exceed 1000 characters"),
  statusTransition: z
    .nativeEnum(ComplaintStatus, {
      errorMap: () => ({ message: "Invalid status transition" }),
    })
    .optional(),
});

export const listComplaintsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.nativeEnum(ComplaintStatus).optional(),
  priority: z.nativeEnum(ComplaintPriority).optional(),
  category: z.nativeEnum(ComplaintCategory).optional(),
  roomId: z.coerce.number().int().positive().optional(),
  memberId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().optional(),
  isMaintenance: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
});

export const complaintIdParamSchema = z.object({
  id: z.coerce
    .number({ required_error: "Complaint ID is required" })
    .int("Complaint ID must be an integer")
    .positive("Complaint ID must be a positive integer"),
});

export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;
export type UpdateComplaintStatusInput = z.infer<typeof updateComplaintStatusSchema>;
export type AddComplaintUpdateInput = z.infer<typeof addComplaintUpdateSchema>;
export type ListComplaintsParams = z.infer<typeof listComplaintsSchema>;
