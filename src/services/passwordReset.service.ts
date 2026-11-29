import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { generateSecureToken, hashToken } from "../utils/cryptoToken.js";
import { sendEmail, renderPasswordResetEmail } from "./email.service.js";
import { UserRole, TokenType } from "@prisma/client";
import { AccountStatus } from "../types/auth.types.js";
import { ResetPasswordInput } from "../validators/auth.validators.js";
import { maskEmail } from "./accountActivation.service.js";

const GENERIC_RESET_RESPONSE =
  "If an eligible account exists for this email, password reset instructions will be sent.";

/**
 * Initiates the password recovery workflow.
 * Implements strict anti-enumeration: returns identical generic response regardless of whether
 * the email exists or belongs to an eligible account.
 */
export async function requestPasswordReset(email: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  // Security guard: Only active MEMBER accounts are eligible for member password recovery
  // Do not process OWNER accounts, inactive accounts, or pending activation accounts
  if (!user || user.role !== UserRole.MEMBER || user.accountStatus !== AccountStatus.ACTIVE || !user.isActive) {
    return {
      success: true,
      message: GENERIC_RESET_RESPONSE,
    };
  }

  // Generate high-entropy raw token and store only its SHA-256 hash (30-minute expiry)
  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

  await prisma.$transaction(async (tx) => {
    // Revoke any previous unused reset tokens for this user
    await tx.accountToken.updateMany({
      where: {
        userId: user.id,
        type: TokenType.PASSWORD_RESET,
        usedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    // Create fresh single-use reset token
    await tx.accountToken.create({
      data: {
        userId: user.id,
        tokenHash,
        type: TokenType.PASSWORD_RESET,
        expiresAt,
      },
    });
  });

  // Render and dispatch reset email
  const emailTemplate = renderPasswordResetEmail({
    fullName: user.name,
    email: user.email,
    resetToken: rawToken,
  });

  await sendEmail({
    to: user.email,
    subject: emailTemplate.subject,
    html: emailTemplate.html,
    text: emailTemplate.text,
    category: "PASSWORD_RESET",
  });

  return {
    success: true,
    message: GENERIC_RESET_RESPONSE,
    // Provide development preview URL only in development/test mode for automated verification
    devPreviewUrl:
      process.env.NODE_ENV !== "production"
        ? `${process.env.CLIENT_URL || "http://localhost:5173"}/member/reset-password?token=${rawToken}`
        : undefined,
  };
}

/**
 * Validates a password reset token without consuming it.
 */
export async function validatePasswordResetToken(rawToken: string) {
  if (!rawToken || !rawToken.trim()) {
    throw new AppError("Password reset token is required.", 400, undefined, "TOKEN_REQUIRED");
  }

  const tokenHash = hashToken(rawToken);

  const tokenRecord = await prisma.accountToken.findUnique({
    where: { tokenHash },
    include: {
      user: true,
    },
  });

  if (!tokenRecord || tokenRecord.type !== TokenType.PASSWORD_RESET) {
    throw new AppError("Invalid or unknown password reset token.", 400, undefined, "TOKEN_INVALID");
  }

  if (tokenRecord.revokedAt !== null) {
    throw new AppError(
      "This password reset link has been invalidated by a newer reset request.",
      400,
      undefined,
      "TOKEN_REVOKED"
    );
  }

  if (tokenRecord.usedAt !== null) {
    throw new AppError(
      "This password reset link has already been used.",
      400,
      undefined,
      "TOKEN_ALREADY_USED"
    );
  }

  if (tokenRecord.expiresAt < new Date()) {
    throw new AppError(
      "This password reset link has expired (30-minute limit exceeded). Please request a new link.",
      400,
      undefined,
      "TOKEN_EXPIRED"
    );
  }

  if (tokenRecord.user.role !== UserRole.MEMBER) {
    throw new AppError(
      "This reset link is not valid for resident accounts.",
      403,
      undefined,
      "FORBIDDEN"
    );
  }

  if (tokenRecord.user.accountStatus === AccountStatus.SUSPENDED) {
    throw new AppError(
      "Your account has been suspended. Please contact PG management.",
      403,
      undefined,
      "ACCOUNT_SUSPENDED"
    );
  }

  if (tokenRecord.user.accountStatus === AccountStatus.DEACTIVATED) {
    throw new AppError(
      "Your account is currently inactive. Please contact PG management.",
      403,
      undefined,
      "ACCOUNT_INACTIVE"
    );
  }

  return {
    valid: true,
    email: tokenRecord.user.email,
    maskedEmail: maskEmail(tokenRecord.user.email),
    fullName: tokenRecord.user.name,
    tokenRecord,
    user: tokenRecord.user,
  };
}

/**
 * Consumes the reset token, updates the password hash, and increments tokenVersion to revoke all active sessions.
 */
export async function resetPasswordWithToken(input: ResetPasswordInput) {
  const { tokenRecord, user } = await validatePasswordResetToken(input.token);

  // Hash new password with 10 salt rounds
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(input.password, salt);

  // Transactionally update password, increment tokenVersion, and mark token as used
  await prisma.$transaction(async (tx) => {
    // 1. Mark current reset token as used
    await tx.accountToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: new Date() },
    });

    // 2. Revoke any other unused reset tokens for this user
    await tx.accountToken.updateMany({
      where: {
        userId: user.id,
        type: TokenType.PASSWORD_RESET,
        id: { not: tokenRecord.id },
        usedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    // 3. Update passwordHash and increment tokenVersion (revoking any existing cookies/sessions)
    await tx.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
    });
  });

  return {
    success: true,
    message: "Password reset successful. Please sign in with your new password.",
  };
}
