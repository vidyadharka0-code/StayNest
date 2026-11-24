import { Router } from "express";
import { UserRole } from "@prisma/client";
import { getRoom, getBedsByRoom } from "../controllers/room.controller.js";
import { authenticate, requireRole } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { roomIdParamSchema } from "../validators/inventory.validators.js";

const router = Router();

// All room endpoints require authenticated owner access
router.use(authenticate, requireRole(UserRole.OWNER));

// GET /api/rooms/:roomId - Full room details with bed listings
router.get(
  "/:roomId",
  validateRequest({ params: roomIdParamSchema, paramStatusCode: 404 }),
  getRoom
);

// GET /api/rooms/:roomId/beds - Individual beds in room with occupant details
router.get(
  "/:roomId/beds",
  validateRequest({ params: roomIdParamSchema, paramStatusCode: 404 }),
  getBedsByRoom
);

export default router;
