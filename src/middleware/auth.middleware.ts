import { Request, Response, NextFunction } from "express";
import { UserRole } from "@prisma/client";
import { verifyToken } from "../utils/token.js";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { env } from "../config/env.js";

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    let token: string | undefined;

    // 1. Try to extract from HTTP-only cookie first
    if (req.cookies && req.cookies[env.COOKIE_NAME]) {
      token = req.cookies[env.COOKIE_NAME];
    }
    // 2. Fallback to Authorization header if provided
    else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      throw new AppError("Authentication required. Please log in.", 401, undefined);
    }

    // 3. Verify JWT signature and expiration
    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      throw new AppError("Invalid or expired session. Please log in again.", 401, undefined);
    }

    // 4. Check if user still exists in database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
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
      throw new AppError("User account belonging to this token no longer exists.", 401, undefined);
    }

    // 5. Prevent inactive users from accessing protected resources
    if (!user.isActive) {
      throw new AppError("Your account is currently inactive. Please contact the PG administrator.", 403, undefined);
    }

    // 6. Attach sanitized user to request context
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError("Authentication required.", 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to perform this action.", 403));
    }
    next();
  };
}
