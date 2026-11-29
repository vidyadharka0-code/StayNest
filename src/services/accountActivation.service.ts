import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { generateSecureToken, hashToken } from "../utils/cryptoToken.js";
import { sendEmail, renderActivationEmail, EmailDeliveryResult } from "./email.service.js";
import { UserRole, TokenType, Prisma } from "@prisma/client";
import { MemberActivateInput } from "../validators/auth.validators.js";
import { AuthenticatedUser, AccountStatus } from "../types/auth.types.js";

/**
 * Mask email for safe public display on the activation page (e.g. ra***@example.com)
 */
export function maskEmail(email: string): string {
  const parts = email.split("@");
  if (parts.length !== 2) return email;
  const [local, domain] = parts;
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`;
  }
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

/**
 * Validates an activation token without consuming it.
 * Verifies authenticity, expiration, and non-reuse.
 */
export async function validateActivationToken(rawToken: string) {
  if (!rawToken || !rawToken.trim()) {
    throw new AppError("Activation token is required.", 400, undefined, "TOKEN_REQUIRED");
  }

  const tokenHash = hashToken(rawToken);

  const tokenRecord = await prisma.accountToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          member: true,
        },
      },
    },
  });

  if (!tokenRecord || tokenRecord.type !== TokenType.ACTIVATION) {
    throw new AppError("Invalid or unknown activation token.", 400, undefined, "TOKEN_INVALID");
  }

  if (tokenRecord.revokedAt !== null) {
    throw new AppError(
      "This invitation link has been revoked or replaced with a newer one. Please contact PG management.",
      400,
      undefined,
      "TOKEN_REVOKED"
    );
  }

  if (tokenRecord.usedAt !== null) {
    throw new AppError(
      "This invitation link has already been used to activate an account. Please sign in.",
      400,
      undefined,
      "TOKEN_ALREADY_USED"
    );
  }

  if (tokenRecord.expiresAt < new Date()) {
    throw new AppError(
      "This activation link has expired (24-hour limit exceeded). Please contact PG management for a new invitation.",
      400,
      undefined,
      "TOKEN_EXPIRED"
    );
  }

  if (tokenRecord.user.role !== UserRole.MEMBER) {
    throw new AppError(
      "Only resident accounts can be activated through this portal.",
      403,
      undefined,
      "FORBIDDEN"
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
 * Consumes the activation token, stores the user's permanent password, and sets status to ACTIVE.
 */
export async function activateMemberAccount(input: MemberActivateInput) {
  const { tokenRecord, user } = await validateActivationToken(input.token);

  // Hash the permanent password with 10 salt rounds
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(input.password, salt);

  // Transactionally consume token, set account ACTIVE, and increment tokenVersion
  const updatedUser = await prisma.$transaction(async (tx) => {
    // 1. Mark token as consumed
    await tx.accountToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: new Date() },
    });

    // 2. Revoke any other unused activation tokens for this user
    await tx.accountToken.updateMany({
      where: {
        userId: user.id,
        type: TokenType.ACTIVATION,
        id: { not: tokenRecord.id },
        usedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    // 3. Update User account to ACTIVE
    return tx.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        accountStatus: AccountStatus.ACTIVE,
        isActive: true,
        tokenVersion: { increment: 1 },
      },
    });
  });

  return {
    id: updatedUser.id,
    name: updatedUser.name,
    email: updatedUser.email,
    role: updatedUser.role,
    accountStatus: updatedUser.accountStatus,
    isActive: updatedUser.isActive,
  };
}

/**
 * Provisions a Member User account (if needed) and dispatches an activation invitation email.
 */
export async function sendMemberInvitation(
  memberId: number,
  options?: { resend?: boolean; actorUserId?: number }
) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: {
      user: true,
    },
  });

  if (!member) {
    throw new AppError("Member not found.", 404, undefined, "MEMBER_NOT_FOUND");
  }

  if (!member.email) {
    throw new AppError(
      "Cannot send invitation: This member does not have an email address registered.",
      400,
      undefined,
      "EMAIL_REQUIRED"
    );
  }

  // Find or create the corresponding User account
  let user = member.user;

  if (!user) {
    // Check if a user already exists with this email or phone
    const existingByEmailOrPhone = await prisma.user.findFirst({
      where: {
        OR: [{ email: member.email }, { phone: member.phone }],
      },
    });

    if (existingByEmailOrPhone) {
      if (existingByEmailOrPhone.role === UserRole.OWNER) {
        throw new AppError(
          "The email or phone is already associated with an administrative account.",
          409,
          undefined,
          "ACCOUNT_CONFLICT"
        );
      }
      user = existingByEmailOrPhone;
      // Link memberId if not already set
      if (!user.memberId) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { memberId: member.id },
        });
      }
    } else {
      // Create new MEMBER user account in PENDING_ACTIVATION status
      // Generate unguessable random placeholder hash until activation is completed
      const placeholderHash = "$PENDING_ACTIVATION$" + generateSecureToken().slice(0, 32);

      user = await prisma.user.create({
        data: {
          name: member.fullName,
          email: member.email,
          phone: member.phone,
          passwordHash: placeholderHash,
          role: UserRole.MEMBER,
          accountStatus: AccountStatus.PENDING_ACTIVATION,
          isActive: false,
          memberId: member.id,
        },
      });
    }
  }

  // If user is already active and this is not an explicit resend request
  if (user.accountStatus === AccountStatus.ACTIVE && !options?.resend) {
    return {
      memberId: member.id,
      userId: user.id,
      email: member.email,
      accountStatus: user.accountStatus,
      isAlreadyActive: true,
      message: "Member account is already active.",
    };
  }

  // Generate cryptographically secure raw token and store its hash (24h expiry)
  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  await prisma.$transaction(async (tx) => {
    // Revoke any previous unused activation tokens
    await tx.accountToken.updateMany({
      where: {
        userId: user!.id,
        type: TokenType.ACTIVATION,
        usedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    // Create fresh activation token
    await tx.accountToken.create({
      data: {
        userId: user!.id,
        tokenHash,
        type: TokenType.ACTIVATION,
        expiresAt,
      },
    });
  });

  // Dispatch activation email
  const emailTemplate = renderActivationEmail({
    fullName: member.fullName,
    email: member.email,
    activationToken: rawToken,
  });

  const deliveryResult: EmailDeliveryResult = await sendEmail({
    to: member.email,
    subject: emailTemplate.subject,
    html: emailTemplate.html,
    text: emailTemplate.text,
    category: "ACTIVATION",
  });

  return {
    memberId: member.id,
    userId: user.id,
    email: member.email,
    accountStatus: user.accountStatus,
    expiresAt,
    deliveryResult,
    // Provide development preview URL only in development/test mode for admin testing
    devPreviewUrl:
      process.env.NODE_ENV !== "production"
        ? `${process.env.CLIENT_URL || "http://localhost:5173"}/member/activate?token=${rawToken}`
        : undefined,
  };
}

/**
 * Revokes any pending activation tokens for a member.
 */
export async function revokeMemberInvitation(memberId: number) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: { user: true },
  });

  if (!member || !member.user) {
    throw new AppError("No user account found for this member.", 404, undefined, "NOT_FOUND");
  }

  const result = await prisma.accountToken.updateMany({
    where: {
      userId: member.user.id,
      type: TokenType.ACTIVATION,
      usedAt: null,
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });

  return {
    success: true,
    revokedCount: result.count,
    message: result.count > 0 ? "Invitation revoked successfully." : "No active invitation was pending.",
  };
}

/**
 * Returns the activation and account lifecycle status for a member.
 */
export async function getMemberAccountStatus(memberId: number) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: {
      user: {
        include: {
          tokens: {
            where: { type: TokenType.ACTIVATION },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
  });

  if (!member) {
    throw new AppError("Member not found.", 404, undefined, "MEMBER_NOT_FOUND");
  }

  const user = member.user;
  const latestToken = user?.tokens?.[0];

  const isTokenActive = Boolean(
    latestToken &&
      latestToken.usedAt === null &&
      latestToken.revokedAt === null &&
      latestToken.expiresAt > new Date()
  );

  return {
    memberId: member.id,
    hasAccount: Boolean(user),
    accountStatus: user?.accountStatus || (member.status === "ACTIVE" ? "UNREGISTERED" : "DEACTIVATED"),
    isActive: user?.isActive || false,
    email: member.email,
    invitationSentAt: latestToken?.createdAt ? latestToken.createdAt.toISOString() : null,
    invitationExpiresAt: latestToken?.expiresAt ? latestToken.expiresAt.toISOString() : null,
    isInvited: isTokenActive,
    canResend: Boolean(!user || user.accountStatus === AccountStatus.PENDING_ACTIVATION),
    canSuspend: Boolean(user && user.accountStatus === AccountStatus.ACTIVE),
    canReactivate: Boolean(user && user.accountStatus === AccountStatus.SUSPENDED),
  };
}

/**
 * Updates a member's account status (SUSPEND or REACTIVATE).
 */
export async function updateMemberAccountStatus(
  memberId: number,
  action: "SUSPEND" | "REACTIVATE",
  _actorUserId?: number
) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: { user: true },
  });

  if (!member || !member.user) {
    throw new AppError("No user account exists for this member.", 404, undefined, "ACCOUNT_NOT_FOUND");
  }

  const user = member.user;

  if (action === "SUSPEND") {
    if (user.accountStatus !== AccountStatus.ACTIVE) {
      throw new AppError("Only active accounts can be suspended.", 400, undefined, "INVALID_STATE");
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        accountStatus: AccountStatus.SUSPENDED,
        isActive: false,
        tokenVersion: { increment: 1 }, // Revoke all active member sessions immediately
      },
    });

    return {
      memberId: member.id,
      userId: updated.id,
      accountStatus: updated.accountStatus,
      isActive: updated.isActive,
      message: `Account for ${member.fullName} has been suspended.`,
    };
  }

  if (action === "REACTIVATE") {
    if (user.accountStatus !== AccountStatus.SUSPENDED) {
      throw new AppError("Only suspended accounts can be reactivated.", 400, undefined, "INVALID_STATE");
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        accountStatus: AccountStatus.ACTIVE,
        isActive: true,
        tokenVersion: { increment: 1 },
      },
    });

    return {
      memberId: member.id,
      userId: updated.id,
      accountStatus: updated.accountStatus,
      isActive: updated.isActive,
      message: `Account for ${member.fullName} has been reactivated.`,
    };
  }

  throw new AppError("Invalid account status action.", 400, undefined, "INVALID_ACTION");
}
