import { Router } from "express";
import { UserRole } from "@prisma/client";
import { getSummary } from "../controllers/dashboard.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

// Dashboard summary requires authenticated owner access
router.use(authenticate, requireRole(UserRole.OWNER));

// GET /api/dashboard/summary - Live PG summary KPIs & inventory breakdown
router.get("/summary", getSummary);

export default router;
