import { Router } from "express";
import { UserRole } from "@prisma/client";
import { getFloors, getRoomsByFloor } from "../controllers/floor.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { floorIdParamSchema } from "../validators/inventory.validators.js";

const router = Router();

// All floor endpoints require authenticated owner access
router.use(authenticate, requireRole(UserRole.OWNER));

// GET /api/floors - List all floors with occupancy statistics
router.get("/", getFloors);

// GET /api/floors/:floorId/rooms - List all 9 rooms for a specific floor
router.get(
  "/:floorId/rooms",
  validateRequest({ params: floorIdParamSchema, paramStatusCode: 404 }),
  getRoomsByFloor
);

export default router;
