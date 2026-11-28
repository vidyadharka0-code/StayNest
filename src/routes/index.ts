import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import floorRoutes from "./floor.routes.js";
import roomRoutes from "./room.routes.js";
import bedRoutes from "./bed.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import memberRoutes from "./member.routes.js";
import assignmentRoutes from "./assignment.routes.js";
import rentRoutes from "./rent.routes.js";
import paymentRoutes from "./payment.routes.js";
import complaintRoutes from "./complaint.routes.js";
import notificationRoutes from "./notification.routes.js";
import announcementRoutes from "./announcement.routes.js";
import memberPortalRoutes from "./memberPortal.routes.js";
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
        floors: {
          list: "GET /api/floors",
          rooms: "GET /api/floors/:floorId/rooms",
        },
        rooms: {
          details: "GET /api/rooms/:roomId",
          beds: "GET /api/rooms/:roomId/beds",
        },
        beds: {
          details: "GET /api/beds/:bedId",
        },
        dashboard: {
          summary: "GET /api/dashboard/summary",
        },
        members: {
          register: "POST /api/members",
          list: "GET /api/members",
          profile: "GET /api/members/:memberId",
          update: "PATCH /api/members/:memberId",
          updateStatus: "PATCH /api/members/:memberId/status",
        },
        assignments: {
          allocate: "POST /api/assignments",
          details: "GET /api/assignments/:assignmentId",
          reassign: "POST /api/assignments/:assignmentId/reassign",
          moveOut: "POST /api/assignments/:assignmentId/move-out",
        },
        rent: {
          generate: "POST /api/rent/generate",
          list: "GET /api/rent",
          details: "GET /api/rent/:rentId",
          summary: "GET /api/rent/summary",
          payments: "GET /api/rent/:rentId/payments",
        },
        payments: {
          record: "POST /api/payments",
          list: "GET /api/payments",
          summary: "GET /api/payments/summary",
          details: "GET /api/payments/:paymentId",
          reverse: "POST /api/payments/:paymentId/reverse",
          receipt: "GET /api/payments/:paymentId/receipt",
        },
        complaints: {
          list: "GET /api/complaints",
          summary: "GET /api/complaints/summary",
          details: "GET /api/complaints/:id",
          create: "POST /api/complaints",
          updateStatus: "PATCH /api/complaints/:id/status",
          addUpdate: "POST /api/complaints/:id/updates",
        },
        notifications: {
          list: "GET /api/notifications",
          markRead: "PATCH /api/notifications/:id/read",
          markAllRead: "POST /api/notifications/read-all",
        },
        announcements: {
          feed: "GET /api/announcements/feed",
          list: "GET /api/announcements",
          details: "GET /api/announcements/:id",
          create: "POST /api/announcements",
          update: "PATCH /api/announcements/:id",
          updateStatus: "PATCH /api/announcements/:id/status",
          delete: "DELETE /api/announcements/:id",
        },
        memberPortal: {
          dashboard: "GET /api/member/dashboard",
          profile: "GET /api/member/profile",
          rent: "GET /api/member/rent",
          payments: "GET /api/member/payments",
          receipt: "GET /api/member/payments/:id/receipt",
          complaints: "GET /api/member/complaints",
          complaintDetails: "GET /api/member/complaints/:id",
          createComplaint: "POST /api/member/complaints",
        },
      },
    },
    "StayNest API Gateway"
  );
});

// Mount modular sub-routes
router.use("/", healthRoutes);
router.use("/auth", authRoutes);
router.use("/floors", floorRoutes);
router.use("/rooms", roomRoutes);
router.use("/beds", bedRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/members", memberRoutes);
router.use("/assignments", assignmentRoutes);
router.use("/rent", rentRoutes);
router.use("/payments", paymentRoutes);
router.use("/complaints", complaintRoutes);
router.use("/notifications", notificationRoutes);
router.use("/announcements", announcementRoutes);
router.use("/member", memberPortalRoutes);

export default router;
