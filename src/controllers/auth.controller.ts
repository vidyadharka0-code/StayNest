import { Request, Response, NextFunction } from "express";
import { loginUser, getUserProfile, changeUserPassword } from "../services/auth.service.js";
import { getAuthCookieOptions, getClearCookieOptions, verifyToken } from "../utils/token.js";
import { sendSuccess } from "../utils/response.js";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { user, token } = await loginUser(req.body);

    // Set secure HTTP-only cookie
    res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());

    sendSuccess(
      res,
      { user },
      "Login successful",
      200
    );
  } catch (error) {
    next(error);
  }
}

export async function logout(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Clear the authentication cookie
    res.clearCookie(env.COOKIE_NAME, getClearCookieOptions());

    sendSuccess(
      res,
      { loggedOut: true },
      "Logged out successfully",
      200
    );
  } catch (error) {
    next(error);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await getUserProfile(req.user!.id);
    sendSuccess(res, { user }, "User profile retrieved successfully", 200);
  } catch (error) {
    next(error);
  }
}

export async function getStatus(req: Request, res: Response): Promise<void> {
  let user = req.user;

  if (!user && req.cookies && req.cookies[env.COOKIE_NAME]) {
    try {
      const payload = verifyToken(req.cookies[env.COOKIE_NAME]);
      const dbUser = await prisma.user.findUnique({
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
      if (dbUser && dbUser.isActive) {
        user = dbUser;
      }
    } catch {
      // Token invalid or expired
    }
  }

  if (user) {
    sendSuccess(
      res,
      {
        isAuthenticated: true,
        user,
      },
      "User is authenticated",
      200
    );
  } else {
    sendSuccess(
      res,
      {
        isAuthenticated: false,
      },
      "User is not authenticated",
      200
    );
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { user, token } = await changeUserPassword(req.user!.id, req.body);

    // Update session cookie with the new token
    res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());

    sendSuccess(
      res,
      { user },
      "Password changed successfully",
      200
    );
  } catch (error) {
    next(error);
  }
}
