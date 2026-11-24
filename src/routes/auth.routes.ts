import { Router } from "express";
import { login, logout, getMe, getStatus, changePassword } from "../controllers/auth.controller.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { loginSchema, changePasswordSchema } from "../validators/auth.validators.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { loginRateLimiter } from "../middleware/rateLimiter.js";

const router = Router();

// Public routes
router.post("/login", loginRateLimiter, validateRequest({ body: loginSchema }), login);
router.post("/logout", logout);
router.get("/status", getStatus);

// Protected routes (strictly require valid session/token)
router.get("/me", authenticate, getMe);
router.post("/change-password", authenticate, validateRequest({ body: changePasswordSchema }), changePassword);

export default router;
