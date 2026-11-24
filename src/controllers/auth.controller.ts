import { Request, Response, NextFunction } from "express";
import { loginUser, logoutUser, getUserProfile, changeUserPassword } from "../services/auth.service.js";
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

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // 1. Identify user from cookie or Authorization header to invalidate session server-side
    let token: string | undefined;
    if (req.cookies && req.cookies[env.COOKIE_NAME]) {
      token = req.cookies[env.COOKIE_NAME];
    } else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (token) {
      try {
        const payload = verifyToken(token);
        await logoutUser(payload.userId);
      } catch {
        // Token was already invalid/expired; continue with cookie clearance
      }
    }

    // 2. Clear the authentication cookie
    res.clearCookie(env.COOKIE_NAME, getClearCookieOptions());

    sendSuccess(
      res,
      { loggedOut: true },
      "Logged out successfully. Session invalidated server-side.",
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
          tokenVersion: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      // Check active status AND tokenVersion match
      if (dbUser && dbUser.isActive && dbUser.tokenVersion === payload.tokenVersion) {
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
      "Password changed successfully. Prior sessions have been invalidated.",
      200
    );
  } catch (error) {
    next(error);
  }
}
