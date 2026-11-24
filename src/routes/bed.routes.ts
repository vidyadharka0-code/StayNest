import { Router } from "express";
import { UserRole } from "@prisma/client";
import { getBed } from "../controllers/bed.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { bedIdParamSchema } from "../validators/inventory.validators.js";

const router = Router();

// All bed endpoints require authenticated owner access
router.use(authenticate, requireRole(UserRole.OWNER));

// GET /api/beds/:bedId - Detailed bed information with room and occupant data
router.get(
  "/:bedId",
  validateRequest({ params: bedIdParamSchema, paramStatusCode: 404 }),
  getBed
);

export default router;
