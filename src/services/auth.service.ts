import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { generateToken } from "../utils/token.js";
import { LoginInput, ChangePasswordInput } from "../validators/auth.validators.js";
import { AuthenticatedUser } from "../types/express.js";

export interface AuthResult {
  user: AuthenticatedUser;
  token: string;
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  // If user exists and is pending activation, guide them to activation
  if (user && user.accountStatus === "PENDING_ACTIVATION") {
    throw new AppError(
      "Your account has not been activated yet. Please check your invitation email to activate your account.",
      403,
      undefined,
      "ACCOUNT_PENDING_ACTIVATION"
    );
  }

  // Timing attack mitigation: always execute bcrypt compare even if user not found
  const passwordToCompare = user ? user.passwordHash : "$2a$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ012";
  const isMatch = await bcrypt.compare(input.password, passwordToCompare);

  if (!user || !isMatch) {
    // Generic error to prevent email enumeration
    throw new AppError("Invalid email or password.", 401, undefined, "INVALID_CREDENTIALS");
  }

  if (user.accountStatus === "SUSPENDED") {
    throw new AppError(
      "Your account has been suspended. Please contact PG management.",
      403,
      undefined,
      "ACCOUNT_SUSPENDED"
    );
  }

  if (!user.isActive || user.accountStatus === "DEACTIVATED") {
    throw new AppError(
      "Your account is currently inactive. Please contact the PG administrator.",
      403,
      undefined,
      "ACCOUNT_INACTIVE"
    );
  }

  // Create sanitized user representation without passwordHash
  const sanitizedUser: AuthenticatedUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    accountStatus: user.accountStatus,
    tokenVersion: user.tokenVersion,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  const token = generateToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    tokenVersion: user.tokenVersion,
  });

  return { user: sanitizedUser, token };
}

export async function logoutUser(userId: number): Promise<void> {
  // Server-side session invalidation: increment token_version in database
  // This invalidates all tokens signed with the previous token_version
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  });
}

export async function getUserProfile(userId: number): Promise<AuthenticatedUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      accountStatus: true,
      tokenVersion: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new AppError("User not found.", 404, undefined, "USER_NOT_FOUND");
  }

  if (!user.isActive) {
    throw new AppError("Your account is currently inactive.", 403, undefined, "ACCOUNT_INACTIVE");
  }

  return user;
}

export async function changeUserPassword(
  userId: number,
  input: ChangePasswordInput
): Promise<AuthResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError("User not found.", 404, undefined, "USER_NOT_FOUND");
  }

  // Verify current password
  const isCurrentMatch = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!isCurrentMatch) {
    throw new AppError("The current password provided is incorrect.", 400, undefined, "INCORRECT_PASSWORD");
  }

  // Hash new password
  const salt = await bcrypt.genSalt(10);
  const newHash = await bcrypt.hash(input.newPassword, salt);

  // Update in database and increment tokenVersion (invalidates all other active sessions)
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: newHash,
      tokenVersion: { increment: 1 },
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      accountStatus: true,
      tokenVersion: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  // Issue fresh token with the new tokenVersion
  const token = generateToken({
    userId: updatedUser.id,
    email: updatedUser.email,
    role: updatedUser.role,
    tokenVersion: updatedUser.tokenVersion,
  });

  return { user: updatedUser, token };
}
