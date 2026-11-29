import { Request, Response, NextFunction } from "express";
import { loginUser, logoutUser, getUserProfile, changeUserPassword } from "../services/auth.service.js";
import {
  validateActivationToken,
  activateMemberAccount,
} from "../services/accountActivation.service.js";
import {
  requestPasswordReset,
  validatePasswordResetToken,
  resetPasswordWithToken,
} from "../services/passwordReset.service.js";
import { getAuthCookieOptions, getClearCookieOptions, verifyToken } from "../utils/token.js";
import { sendSuccess } from "../utils/response.js";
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
      const dbUser = await getUserProfile(payload.userId);
      // Check active status AND tokenVersion match
      if (dbUser && dbUser.isActive && dbUser.tokenVersion === payload.tokenVersion) {
        user = dbUser;
      }
    } catch {
      // Token invalid, expired, or user not found/inactive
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

export async function activateMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await activateMemberAccount(req.body);
    sendSuccess(res, { user }, "Account activated successfully. You can now log in.", 200);
  } catch (error) {
    next(error);
  }
}

export async function getActivationStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = (req.query.token as string) || "";
    const result = await validateActivationToken(token);
    sendSuccess(
      res,
      {
        valid: true,
        email: result.email,
        maskedEmail: result.maskedEmail,
        fullName: result.fullName,
      },
      "Activation token is valid",
      200
    );
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await requestPasswordReset(req.body.email);
    sendSuccess(res, result, result.message, 200);
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await resetPasswordWithToken(req.body);
    sendSuccess(
      res,
      result,
      "Password has been reset successfully. Please sign in with your new password.",
      200
    );
  } catch (error) {
    next(error);
  }
}

export async function getResetTokenStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = (req.query.token as string) || "";
    const result = await validatePasswordResetToken(token);
    sendSuccess(
      res,
      {
        valid: true,
        maskedEmail: result.maskedEmail,
        fullName: result.fullName,
      },
      "Password reset token is valid",
      200
    );
  } catch (error) {
    next(error);
  }
}
