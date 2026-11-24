import { z } from "zod";
import { RentStatus } from "@prisma/client";

export const generateRentSchema = z.object({
  billingMonth: z.coerce
    .number({ required_error: "billingMonth is required" })
    .int("billingMonth must be an integer")
    .min(1, "billingMonth must be between 1 and 12")
    .max(12, "billingMonth must be between 1 and 12"),
  billingYear: z.coerce
    .number({ required_error: "billingYear is required" })
    .int("billingYear must be an integer")
    .min(2000, "billingYear must be at least 2000")
    .max(2100, "billingYear cannot exceed 2100"),
  dueDay: z.coerce
    .number()
    .int("dueDay must be an integer")
    .min(1, "dueDay must be between 1 and 28")
    .max(28, "dueDay must be between 1 and 28")
    .optional()
    .default(5),
});

export const listRentSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  billingMonth: z.coerce.number().int().min(1).max(12).optional(),
  billingYear: z.coerce.number().int().min(2000).max(2100).optional(),
  status: z.nativeEnum(RentStatus).optional(),
  search: z.string().trim().optional(),
  floorId: z.coerce.number().int().positive().optional(),
  roomId: z.coerce.number().int().positive().optional(),
});

export const rentIdParamSchema = z.object({
  rentId: z.coerce.number({ required_error: "rentId is required" }).int().positive("Invalid rent record ID"),
});

export const rentSummarySchema = z.object({
  billingMonth: z.coerce.number().int().min(1).max(12).optional(),
  billingYear: z.coerce.number().int().min(2000).max(2100).optional(),
});

export type GenerateRentInput = z.infer<typeof generateRentSchema>;
export type ListRentParams = z.infer<typeof listRentSchema>;
export type RentSummaryParams = z.infer<typeof rentSummarySchema>;
