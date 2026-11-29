import { Router } from "express";
import {
  login,
  logout,
  getMe,
  getStatus,
  changePassword,
  activateMember,
  getActivationStatus,
  forgotPassword,
  resetPassword,
  getResetTokenStatus,
} from "../controllers/auth.controller.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  loginSchema,
  changePasswordSchema,
  memberActivateSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/auth.validators.js";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  loginRateLimiter,
  forgotPasswordRateLimiter,
  activationRateLimiter,
} from "../middleware/rateLimiter.js";

const router = Router();

// Public routes
router.post("/login", loginRateLimiter, validateRequest({ body: loginSchema }), login);
router.post("/logout", logout);
router.get("/status", getStatus);

// Member account onboarding & password recovery routes (public)
router.get("/member/activation-status", getActivationStatus);
router.post(
  "/member/activate",
  activationRateLimiter,
  validateRequest({ body: memberActivateSchema }),
  activateMember
);
router.get("/member/reset-status", getResetTokenStatus);
router.post(
  "/member/forgot-password",
  forgotPasswordRateLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  forgotPassword
);
router.post(
  "/member/reset-password",
  forgotPasswordRateLimiter,
  validateRequest({ body: resetPasswordSchema }),
  resetPassword
);

// Protected routes (strictly require valid session/token)
router.get("/me", authenticate, getMe);
router.post("/change-password", authenticate, validateRequest({ body: changePasswordSchema }), changePassword);

export default router;
