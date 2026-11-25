import { z } from "zod";

const indianPhoneRegex = /^(\+91|0)?[6-9]\d{9}$/;

export const createMemberSchema = z.object({
  fullName: z
    .string({ required_error: "Full name is required" })
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(150, "Full name cannot exceed 150 characters"),
  phone: z
    .string({ required_error: "Phone number is required" })
    .trim()
    .min(10, "Phone number must be at least 10 digits")
    .max(20, "Phone number cannot exceed 20 characters")
    .refine(
      (val) => indianPhoneRegex.test(val.replace(/[\s\-\(\)]/g, "")),
      "Please provide a valid 10-digit Indian mobile number"
    ),
  email: z
    .string()
    .trim()
    .email("Invalid email format")
    .max(191, "Email cannot exceed 191 characters")
    .optional()
    .nullable()
    .or(z.literal("")),
  idProofType: z
    .enum(["Aadhaar", "PAN", "Passport", "Driving License", "Voter ID", "Other"], {
      invalid_type_error: "Invalid ID proof type",
    })
    .default("Aadhaar"),
  idProofNumber: z
    .string({ required_error: "ID proof number is required" })
    .trim()
    .min(4, "ID proof number must be at least 4 characters")
    .max(50, "ID proof number cannot exceed 50 characters"),
  emergencyContactName: z
    .string({ required_error: "Emergency contact name is required" })
    .trim()
    .min(2, "Emergency contact name must be at least 2 characters")
    .max(150, "Emergency contact name cannot exceed 150 characters"),
  emergencyContactRelation: z
    .string({ required_error: "Emergency contact relation is required" })
    .trim()
    .min(2, "Emergency contact relation must be at least 2 characters")
    .max(50, "Emergency contact relation cannot exceed 50 characters"),
  emergencyContactPhone: z
    .string({ required_error: "Emergency contact phone is required" })
    .trim()
    .min(10, "Emergency contact phone must be at least 10 digits")
    .max(20, "Emergency contact phone cannot exceed 20 characters")
    .refine(
      (val) => indianPhoneRegex.test(val.replace(/[\s\-\(\)]/g, "")),
      "Please provide a valid 10-digit mobile number for emergency contact"
    ),
});

export const updateMemberSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(150, "Full name cannot exceed 150 characters")
      .optional(),
    phone: z
      .string()
      .trim()
      .min(10, "Phone number must be at least 10 digits")
      .max(20, "Phone number cannot exceed 20 characters")
      .refine(
        (val) => indianPhoneRegex.test(val.replace(/[\s\-\(\)]/g, "")),
        "Please provide a valid 10-digit Indian mobile number"
      )
      .optional(),
    email: z
      .string()
      .trim()
      .email("Invalid email format")
      .max(191, "Email cannot exceed 191 characters")
      .optional()
      .nullable()
      .or(z.literal("")),
    idProofType: z.any().optional(),
    idProofNumber: z.any().optional(),
    emergencyContactName: z
      .string()
      .trim()
      .min(2, "Emergency contact name must be at least 2 characters")
      .max(150, "Emergency contact name cannot exceed 150 characters")
      .optional(),
    emergencyContactRelation: z
      .string()
      .trim()
      .min(2, "Emergency contact relation must be at least 2 characters")
      .max(50, "Emergency contact relation cannot exceed 50 characters")
      .optional(),
    emergencyContactPhone: z
      .string()
      .trim()
      .min(10, "Emergency contact phone must be at least 10 digits")
      .max(20, "Emergency contact phone cannot exceed 20 characters")
      .refine(
        (val) => indianPhoneRegex.test(val.replace(/[\s\-\(\)]/g, "")),
        "Please provide a valid 10-digit mobile number for emergency contact"
      )
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.idProofType !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["idProofType"],
        message: "KYC identification document type is immutable and cannot be updated via profile updates",
      });
    }
    if (data.idProofNumber !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["idProofNumber"],
        message: "KYC identification document number is immutable and cannot be updated via profile updates",
      });
    }
    const editableKeys = [
      "fullName",
      "phone",
      "email",
      "emergencyContactName",
      "emergencyContactRelation",
      "emergencyContactPhone",
    ] as const;
    const hasEditableField = editableKeys.some((k) => data[k] !== undefined);
    if (!hasEditableField && data.idProofType === undefined && data.idProofNumber === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one editable field must be provided for update",
      });
    }
  });

export const updateMemberStatusSchema = z.object({
  status: z.enum(["ACTIVE", "INACTIVE"], {
    required_error: "Status is required (ACTIVE or INACTIVE)",
    invalid_type_error: "Status must be either ACTIVE or INACTIVE",
  }),
});

export const memberIdParamSchema = z.object({
  memberId: z.coerce.number().int().positive("Invalid member ID"),
});

export const listMembersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  floorNumber: z.coerce.number().int().min(1).max(4).optional(),
  roomId: z.coerce.number().int().positive().optional(),
  roomNumber: z.string().trim().optional(),
  sortBy: z.enum(["name", "createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateMemberInput = z.infer<typeof createMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;
export type UpdateMemberStatusInput = z.infer<typeof updateMemberStatusSchema>;
export type ListMembersQuery = z.infer<typeof listMembersQuerySchema>;
