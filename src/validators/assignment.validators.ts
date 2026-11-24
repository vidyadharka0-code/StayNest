import { z } from "zod";

const dateStringRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createAssignmentSchema = z
  .object({
    memberId: z.coerce.number({ required_error: "Member ID is required" }).int().positive("Invalid member ID"),
    bedId: z.coerce.number({ required_error: "Bed ID is required" }).int().positive("Invalid bed ID"),
    startDate: z.string().regex(dateStringRegex, "Start date must be in YYYY-MM-DD format").optional(),
    joiningDate: z.string().regex(dateStringRegex, "Joining date must be in YYYY-MM-DD format").optional(),
    agreedMonthlyRent: z.coerce
      .number({ required_error: "Agreed monthly rent is required" })
      .positive("Agreed monthly rent must be greater than 0"),
    securityDeposit: z.coerce
      .number()
      .min(0, "Security deposit cannot be negative")
      .default(0),
    rentDueDay: z.coerce
      .number()
      .int()
      .min(1, "Rent due day must be between 1 and 31")
      .max(31, "Rent due day must be between 1 and 31")
      .default(5),
    notes: z.string().max(1000, "Notes cannot exceed 1000 characters").optional().nullable(),
  })
  .refine(
    (data) => !!data.startDate || !!data.joiningDate,
    "Either startDate or joiningDate must be provided in YYYY-MM-DD format"
  );

export const reassignBedSchema = z
  .object({
    newBedId: z.coerce.number({ required_error: "New bed ID is required" }).int().positive("Invalid new bed ID"),
    effectiveDate: z.string().regex(dateStringRegex, "Effective date must be in YYYY-MM-DD format").optional(),
    reassignmentDate: z.string().regex(dateStringRegex, "Reassignment date must be in YYYY-MM-DD format").optional(),
    newAgreedRent: z.coerce.number().positive("New agreed rent must be greater than 0").optional(),
    notes: z.string().max(1000, "Notes cannot exceed 1000 characters").optional().nullable(),
  })
  .refine(
    (data) => !!data.effectiveDate || !!data.reassignmentDate,
    "Either effectiveDate or reassignmentDate must be provided in YYYY-MM-DD format"
  );

export const moveOutSchema = z
  .object({
    moveOutDate: z.string().regex(dateStringRegex, "Move-out date must be in YYYY-MM-DD format").optional(),
    endDate: z.string().regex(dateStringRegex, "End date must be in YYYY-MM-DD format").optional(),
    notes: z.string().max(1000, "Notes cannot exceed 1000 characters").optional().nullable(),
  })
  .refine(
    (data) => !!data.moveOutDate || !!data.endDate,
    "Either moveOutDate or endDate must be provided in YYYY-MM-DD format"
  );

export const assignmentIdParamSchema = z.object({
  assignmentId: z.coerce.number().int().positive("Invalid assignment ID"),
});

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type ReassignBedInput = z.infer<typeof reassignBedSchema>;
export type MoveOutInput = z.infer<typeof moveOutSchema>;
