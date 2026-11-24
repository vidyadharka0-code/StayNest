import { Router } from "express";
import healthRoutes from "./health.routes.js";
import { sendSuccess } from "../utils/response.js";

const router = Router();

// Root API information
router.get("/", (_req, res) => {
  sendSuccess(res, {
    service: "StayNest Backend API",
    version: "1.0.0",
    property: "StayNest – Bengaluru Main Branch (36 Rooms · 128 Beds)",
    endpoints: {
      health: "/api/health",
    },
  }, "StayNest API Gateway");
});

// Mount modular sub-routes
router.use("/", healthRoutes);

export default router;
