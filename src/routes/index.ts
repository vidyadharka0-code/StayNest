import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import { sendSuccess } from "../utils/response.js";

const router = Router();

// Root API information
router.get("/", (_req, res) => {
  sendSuccess(
    res,
    {
      service: "StayNest Backend API",
      version: "1.0.0",
      property: "StayNest – Bengaluru Main Branch (36 Rooms · 128 Beds)",
      endpoints: {
        health: "/api/health",
        auth: {
          login: "POST /api/auth/login",
          logout: "POST /api/auth/logout",
          me: "GET /api/auth/me",
          status: "GET /api/auth/status",
          changePassword: "POST /api/auth/change-password",
        },
      },
    },
    "StayNest API Gateway"
  );
});

// Mount modular sub-routes
router.use("/", healthRoutes);
router.use("/auth", authRoutes);

export default router;
