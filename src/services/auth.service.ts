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

  // Timing attack mitigation: always execute bcrypt compare even if user not found
  const passwordToCompare = user ? user.passwordHash : "$2a$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ012";
  const isMatch = await bcrypt.compare(input.password, passwordToCompare);

  if (!user || !isMatch) {
    // Generic error to prevent email enumeration
    throw new AppError("Invalid email or password.", 401);
  }

  // Check if account is active
  if (!user.isActive) {
    throw new AppError("Your account is currently inactive. Please contact the PG administrator.", 403);
  }

  // Create sanitized user representation without passwordHash
  const sanitizedUser: AuthenticatedUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  const token = generateToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return { user: sanitizedUser, token };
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
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  if (!user.isActive) {
    throw new AppError("Your account is currently inactive.", 403);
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
    throw new AppError("User not found.", 404);
  }

  // Verify current password
  const isCurrentMatch = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!isCurrentMatch) {
    throw new AppError("The current password provided is incorrect.", 400);
  }

  // Hash new password
  const salt = await bcrypt.genSalt(10);
  const newHash = await bcrypt.hash(input.newPassword, salt);

  // Update in database
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  // Issue fresh token
  const token = generateToken({
    userId: updatedUser.id,
    email: updatedUser.email,
    role: updatedUser.role,
  });

  return { user: updatedUser, token };
}
