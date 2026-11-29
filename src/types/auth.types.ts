import { UserRole } from "@prisma/client";

export const AccountStatus = {
  PENDING_ACTIVATION: "PENDING_ACTIVATION",
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  DEACTIVATED: "DEACTIVATED",
} as const;

export type AccountStatus = (typeof AccountStatus)[keyof typeof AccountStatus];

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  accountStatus: AccountStatus;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}
