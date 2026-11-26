import { z } from "zod";

export const listNotificationsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  isRead: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
});

export const notificationIdParamSchema = z.object({
  id: z.coerce
    .number({ required_error: "Notification ID is required" })
    .int("Notification ID must be an integer")
    .positive("Notification ID must be a positive integer"),
});

export type ListNotificationsParams = z.infer<typeof listNotificationsSchema>;
