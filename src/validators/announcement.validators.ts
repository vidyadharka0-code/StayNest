import { z } from "zod";
import { AnnouncementPriority } from "@prisma/client";

export const createAnnouncementSchema = z.object({
  title: z
    .string({ required_error: "Title is required" })
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title must not exceed 200 characters"),
  content: z
    .string({ required_error: "Content is required" })
    .trim()
    .min(5, "Content must be at least 5 characters")
    .max(5000, "Content must not exceed 5000 characters"),
  priority: z
    .nativeEnum(AnnouncementPriority)
    .default(AnnouncementPriority.NORMAL),
  expiresAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Expiration date must be in YYYY-MM-DD format")
    .nullable()
    .optional(),
  propertyId: z
    .number()
    .int()
    .positive()
    .optional(),
});

export const updateAnnouncementSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title must not exceed 200 characters")
    .optional(),
  content: z
    .string()
    .trim()
    .min(5, "Content must be at least 5 characters")
    .max(5000, "Content must not exceed 5000 characters")
    .optional(),
  priority: z
    .nativeEnum(AnnouncementPriority)
    .optional(),
  expiresAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Expiration date must be in YYYY-MM-DD format")
    .nullable()
    .optional(),
});

export const updateAnnouncementStatusSchema = z.object({
  isActive: z.boolean({ required_error: "isActive boolean flag is required" }),
  newExpiresAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Expiration date must be in YYYY-MM-DD format")
    .optional(),
});

export const listAnnouncementsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  priority: z.nativeEnum(AnnouncementPriority).optional(),
  status: z.enum(["ALL", "ACTIVE", "EXPIRED", "ARCHIVED", "DEACTIVATED"]).default("ALL"),
  includeArchived: z.coerce.boolean().optional(),
});

export const announcementIdParamSchema = z.object({
  id: z.coerce
    .number({ required_error: "Announcement ID is required" })
    .int("Announcement ID must be an integer")
    .positive("Announcement ID must be a positive integer"),
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
export type UpdateAnnouncementStatusInput = z.infer<typeof updateAnnouncementStatusSchema>;
export type ListAnnouncementsQuery = z.infer<typeof listAnnouncementsSchema>;
