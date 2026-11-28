import "./test-preflight.js";
/**
 * StayNest – Phase 7F Integration Test Suite
 *
 * Covers:
 * Suite 1: Frontend Files & Component Architecture
 * Suite 2: Security & Token Storage Compliance
 * Suite 3: Owner Authentication & Route Protection
 * Suite 4: Complaint Provisioning & Creation API (POST /api/complaints)
 * Suite 5: Complaints Listing, Filtering & Search (GET /api/complaints)
 * Suite 6: Complaint Summary API (GET /api/complaints/summary)
 * Suite 7: Complaint Details API (GET /api/complaints/:id)
 * Suite 8: Status Progression & Investigation Notes (PATCH /api/complaints/:id/status & POST /api/complaints/:id/updates)
 * Suite 9: Notifications Integration API (GET /api/notifications & PATCH /api/notifications/:id/read)
 * Suite 10: Database Teardown & Seed Isolation
 */

import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import {
  BedStatus,
  MemberStatus,
  AssignmentStatus,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
} from "@prisma/client";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

interface HttpResponse {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: any;
  rawBuffer?: Buffer;
  cookies: string[];
}

function request(
  serverPort: number,
  method: string,
  urlPath: string,
  body?: any,
  cookies?: string[],
  customHeaders?: Record<string, string>
): Promise<HttpResponse> {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : undefined;
    const headers: http.OutgoingHttpHeaders = {
      "Content-Type": "application/json",
      ...customHeaders,
    };

    if (postData) {
      headers["Content-Length"] = Buffer.byteLength(postData);
    }

    if (cookies && cookies.length > 0) {
      headers["Cookie"] = cookies.map((c) => c.split(";")[0]).join("; ");
    }

    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: serverPort,
        path: urlPath,
        method,
        headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const rawBuffer = Buffer.concat(chunks);
          const rawText = rawBuffer.toString("utf-8");
          let parsed: any;
          try {
            parsed = JSON.parse(rawText);
          } catch {
            parsed = rawText;
          }

          const rawCookies = res.headers["set-cookie"] || [];
          const cookieList = Array.isArray(rawCookies) ? rawCookies : [rawCookies];

          resolve({
            status: res.statusCode || 0,
            headers: res.headers,
            body: parsed,
            rawBuffer,
            cookies: cookieList,
          });
        });
      }
    );

    req.on("error", reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function runPhase7fTests() {
  console.log("==================================================================");
  console.log("  StayNest: Phase 7F Complaints & Maintenance Integration Suite");
  console.log("==================================================================\n");

  let totalAssertions = 0;
  let passedAssertions = 0;

  function assert(condition: boolean, message: string) {
    totalAssertions++;
    if (condition) {
      passedAssertions++;
      console.log(`  ✓ ${message}`);
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      throw new Error(`Assertion failed: ${message}`);
    }
  }

  const TEST_PORT = 5128;
  const app = createApp();
  let server: http.Server;

  await new Promise<void>((resolve) => {
    server = app.listen(TEST_PORT, () => {
      resolve();
    });
  });

  let testMemberId: number | null = null;
  let testAssignmentId: number | null = null;
  let testComplaintId: number | null = null;
  let targetBedId = 1;
  let targetRoomId = 1;
  let ownerCookies: string[] = [];

  try {
    // -------------------------------------------------------------------------
    // SUITE 1: Frontend Files & Component Architecture
    // -------------------------------------------------------------------------
    console.log("[Suite 1] Frontend Files & Component Architecture");

    const requiredFiles = [
      "frontend/src/types/complaint.types.ts",
      "frontend/src/types/notification.types.ts",
      "frontend/src/services/complaint.service.ts",
      "frontend/src/services/notification.service.ts",
      "frontend/src/components/complaints/ComplaintStatusBadge.tsx",
      "frontend/src/components/complaints/ComplaintPriorityBadge.tsx",
      "frontend/src/components/complaints/ComplaintCategoryBadge.tsx",
      "frontend/src/components/complaints/ComplaintSummaryCards.tsx",
      "frontend/src/components/complaints/ComplaintFilters.tsx",
      "frontend/src/components/complaints/ComplaintsTable.tsx",
      "frontend/src/components/complaints/ComplaintTimeline.tsx",
      "frontend/src/components/complaints/ComplaintDetailsDialog.tsx",
      "frontend/src/components/complaints/ComplaintUpdateDialog.tsx",
      "frontend/src/components/complaints/CreateComplaintDialog.tsx",
      "frontend/src/components/complaints/MaintenanceOverview.tsx",
      "frontend/src/pages/ComplaintsPage.tsx",
      "frontend/src/pages/ComplaintDetailsPage.tsx",
    ];

    for (const relPath of requiredFiles) {
      const fullPath = path.resolve(__dirname, "..", relPath);
      assert(fs.existsSync(fullPath), `Found required component/file: ${relPath}`);
    }

    // Verify AppRoutes.tsx routing
    const routesContent = fs.readFileSync(
      path.resolve(__dirname, "../frontend/src/routes/AppRoutes.tsx"),
      "utf-8"
    );
    assert(
      routesContent.includes('path="complaints"') && routesContent.includes("ComplaintsPage"),
      "AppRoutes mounts complaints route to ComplaintsPage"
    );
    assert(
      routesContent.includes('path="complaints/:complaintId"') && routesContent.includes("ComplaintDetailsPage"),
      "AppRoutes mounts complaints/:complaintId route to ComplaintDetailsPage"
    );

    // Verify DashboardLayout navigation
    const layoutContent = fs.readFileSync(
      path.resolve(__dirname, "../frontend/src/layouts/DashboardLayout.tsx"),
      "utf-8"
    );
    assert(
      layoutContent.includes('path: "/complaints"') && layoutContent.includes("ready: true"),
      "DashboardLayout has Complaints nav item activated (ready: true)"
    );

    // -------------------------------------------------------------------------
    // SUITE 2: Security & Token Storage Compliance
    // -------------------------------------------------------------------------
    console.log("\n[Suite 2] Security & Token Storage Compliance");

    const frontendSrcDir = path.resolve(__dirname, "../frontend/src");
    function checkDirForTokenStorage(dir: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          checkDirForTokenStorage(full);
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          const content = fs.readFileSync(full, "utf-8");
          const hasLocalToken =
            content.includes("localStorage.setItem('token'") ||
            content.includes('localStorage.setItem("token"');
          const hasSessionToken =
            content.includes("sessionStorage.setItem('token'") ||
            content.includes('sessionStorage.setItem("token"');
          assert(
            !hasLocalToken && !hasSessionToken,
            `No forbidden token storage found in ${path.relative(frontendSrcDir, full)}`
          );
        }
      }
    }
    checkDirForTokenStorage(frontendSrcDir);

    // -------------------------------------------------------------------------
    // SUITE 3: Owner Authentication & Route Protection
    // -------------------------------------------------------------------------
    console.log("\n[Suite 3] Owner Authentication & Route Protection");

    const unauthGetRes = await request(TEST_PORT, "GET", "/api/complaints");
    assert(unauthGetRes.status === 401, "GET /api/complaints without auth returns 401");

    const unauthSummaryRes = await request(TEST_PORT, "GET", "/api/complaints/summary");
    assert(unauthSummaryRes.status === 401, "GET /api/complaints/summary without auth returns 401");

    const unauthNotifRes = await request(TEST_PORT, "GET", "/api/notifications");
    assert(unauthNotifRes.status === 401, "GET /api/notifications without auth returns 401");

    // Login as owner
    const loginRes = await request(
      TEST_PORT,
      "POST",
      "/api/auth/login",
      {
        email: "vidyadharka0@gmail.com",
        password: "Admin@StayNest2026",
      },
      undefined,
      { Origin: "http://localhost:3000" }
    );
    assert(loginRes.status === 200, "Owner login returns 200 OK");
    assert(loginRes.body.success === true, "Owner login body success is true");
    ownerCookies = loginRes.cookies;
    assert(ownerCookies.length > 0, "Owner login sets auth cookies");

    // -------------------------------------------------------------------------
    // SUITE 4: Complaint Provisioning & Creation API
    // -------------------------------------------------------------------------
    console.log("\n[Suite 4] Complaint Provisioning & Creation API (POST /api/complaints)");

    // Find room 101
    const room101 = await prisma.room.findFirst({ where: { roomNumber: "101" } });
    if (room101) targetRoomId = room101.id;

    // Seed test member and bed assignment
    const testMember = await prisma.member.create({
      data: {
        fullName: "Test Complaint Resident",
        phone: "9876543299",
        email: "test.resident7f@example.com",
        idProofType: "Aadhaar",
        idProofNumber: "456789012345",
        emergencyContactName: "Ramesh Verma",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "9845088888",
        status: MemberStatus.ACTIVE,
      },
    });
    testMemberId = testMember.id;

    const testAssignment = await prisma.bedAssignment.create({
      data: {
        memberId: testMemberId,
        bedId: targetBedId,
        agreedMonthlyRent: 8500,
        securityDeposit: 17000,
        rentDueDay: 5,
        startDate: new Date("2026-03-01"),
        status: AssignmentStatus.ACTIVE,
      },
    });
    testAssignmentId = testAssignment.id;

    await prisma.bed.update({
      where: { id: targetBedId },
      data: { status: BedStatus.OCCUPIED },
    });

    // Create complaint via API
    const createRes = await request(
      TEST_PORT,
      "POST",
      "/api/complaints",
      {
        memberId: testMemberId,
        roomId: targetRoomId,
        title: "Bathroom Tap Leaking Continuously",
        description: "The primary washroom tap has severe water leakage causing floor flooding.",
        category: ComplaintCategory.PLUMBING,
        priority: ComplaintPriority.HIGH,
      },
      ownerCookies
    );

    assert(createRes.status === 201, "POST /api/complaints returns 201 Created");
    assert(createRes.body.success === true, "Create complaint response success is true");
    assert(createRes.body.data.id > 0, "Created complaint has valid numeric ID");
    assert(createRes.body.data.status === ComplaintStatus.OPEN, "Initial complaint status is OPEN");
    assert(createRes.body.data.category === ComplaintCategory.PLUMBING, "Complaint category is PLUMBING");
    assert(createRes.body.data.priority === ComplaintPriority.HIGH, "Complaint priority is HIGH");
    testComplaintId = createRes.body.data.id;

    // Verify initial update entry was recorded
    const initialUpdates = await prisma.complaintUpdate.findMany({
      where: { complaintId: testComplaintId! },
    });
    assert(initialUpdates.length >= 1, "Initial creation update recorded in complaint_updates");

    // -------------------------------------------------------------------------
    // SUITE 5: Complaints Listing, Filtering & Search
    // -------------------------------------------------------------------------
    console.log("\n[Suite 5] Complaints Listing, Filtering & Search (GET /api/complaints)");

    const listRes = await request(
      TEST_PORT,
      "GET",
      "/api/complaints?page=1&limit=10",
      undefined,
      ownerCookies
    );
    assert(listRes.status === 200, "GET /api/complaints returns 200 OK");
    assert(Array.isArray(listRes.body.data.complaints), "Response includes complaints array");
    assert(listRes.body.data.total >= 1, "Total complaints count is >= 1");

    // Filter by status=OPEN
    const openRes = await request(
      TEST_PORT,
      "GET",
      "/api/complaints?status=OPEN",
      undefined,
      ownerCookies
    );
    assert(openRes.status === 200, "Filter by status=OPEN returns 200 OK");
    const allOpen = openRes.body.data.complaints.every((c: any) => c.status === "OPEN");
    assert(allOpen, "All returned complaints have OPEN status");

    // Filter by category=PLUMBING
    const plumbingRes = await request(
      TEST_PORT,
      "GET",
      "/api/complaints?category=PLUMBING",
      undefined,
      ownerCookies
    );
    assert(plumbingRes.status === 200, "Filter by category=PLUMBING returns 200 OK");
    const allPlumbing = plumbingRes.body.data.complaints.every((c: any) => c.category === "PLUMBING");
    assert(allPlumbing, "All returned complaints have PLUMBING category");

    // Search query
    const searchRes = await request(
      TEST_PORT,
      "GET",
      "/api/complaints?search=Bathroom",
      undefined,
      ownerCookies
    );
    assert(searchRes.status === 200, "Search query returns 200 OK");
    assert(
      searchRes.body.data.complaints.some((c: any) => c.id === testComplaintId),
      "Search results contain our test complaint"
    );

    // -------------------------------------------------------------------------
    // SUITE 6: Complaint Summary API
    // -------------------------------------------------------------------------
    console.log("\n[Suite 6] Complaint Summary API (GET /api/complaints/summary)");

    const summaryRes = await request(
      TEST_PORT,
      "GET",
      "/api/complaints/summary",
      undefined,
      ownerCookies
    );
    assert(summaryRes.status === 200, "GET /api/complaints/summary returns 200 OK");
    const summary = summaryRes.body.data;
    assert(summary.total >= 1, "Summary total >= 1");
    assert(summary.open >= 1, "Summary open >= 1");
    assert(summary.high >= 1, "Summary high priority >= 1");
    assert(summary.maintenanceCount >= 1, "Summary maintenanceCount >= 1");

    // -------------------------------------------------------------------------
    // SUITE 7: Complaint Details API
    // -------------------------------------------------------------------------
    console.log("\n[Suite 7] Complaint Details API (GET /api/complaints/:id)");

    const detailRes = await request(
      TEST_PORT,
      "GET",
      `/api/complaints/${testComplaintId}`,
      undefined,
      ownerCookies
    );
    assert(detailRes.status === 200, "GET /api/complaints/:id returns 200 OK");
    const detail = detailRes.body.data.complaint;
    assert(detail.id === testComplaintId, "Complaint detail ID matches");
    assert(detail.member !== undefined, "Complaint detail includes member details");
    assert(detail.room !== undefined, "Complaint detail includes room details");
    assert(Array.isArray(detail.updates), "Complaint detail includes updates timeline array");
    assert(
      detail.member.idProofNumberMasked !== undefined &&
        (detail.member.idProofNumberMasked.includes("X") || detail.member.idProofNumberMasked.includes("•")),
      "Member ID proof is properly masked in complaint details API response"
    );

    // -------------------------------------------------------------------------
    // SUITE 8: Status Progression & Investigation Notes
    // -------------------------------------------------------------------------
    console.log("\n[Suite 8] Status Progression & Investigation Notes");

    // Transition: OPEN -> IN_PROGRESS
    const progressRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/complaints/${testComplaintId}/status`,
      {
        status: ComplaintStatus.IN_PROGRESS,
        comment: "Plumber Ramesh assigned to inspect valve leak.",
      },
      ownerCookies
    );
    assert(progressRes.status === 200, "Transition to IN_PROGRESS returns 200 OK");
    assert(
      progressRes.body.data.status === ComplaintStatus.IN_PROGRESS,
      "Complaint status updated to IN_PROGRESS"
    );

    // Add note via updates endpoint
    const updateRes = await request(
      TEST_PORT,
      "POST",
      `/api/complaints/${testComplaintId}/updates`,
      {
        comment: "Washer replaced; checking for secondary pipe leakage.",
        statusTransition: ComplaintStatus.IN_PROGRESS,
      },
      ownerCookies
    );
    assert(updateRes.status === 201, "POST /api/complaints/:id/updates returns 201 Created");
    assert(Boolean(updateRes.body.data.id), "Complaint update returned valid ID");

    // Transition: IN_PROGRESS -> RESOLVED
    const resolveRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/complaints/${testComplaintId}/status`,
      {
        status: ComplaintStatus.RESOLVED,
        comment: "New tap fixture installed and verified completely dry.",
      },
      ownerCookies
    );
    assert(resolveRes.status === 200, "Transition to RESOLVED returns 200 OK");
    assert(
      resolveRes.body.data.status === ComplaintStatus.RESOLVED,
      "Complaint status updated to RESOLVED"
    );
    assert(
      resolveRes.body.data.resolvedAt !== null,
      "resolvedAt timestamp is set on status RESOLVED"
    );

    // Transition: RESOLVED -> CLOSED
    const closeRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/complaints/${testComplaintId}/status`,
      {
        status: ComplaintStatus.CLOSED,
        comment: "Confirmed with tenant that issue is satisfactorily closed.",
      },
      ownerCookies
    );
    assert(closeRes.status === 200, "Transition to CLOSED returns 200 OK");
    assert(
      closeRes.body.data.status === ComplaintStatus.CLOSED,
      "Complaint status updated to CLOSED"
    );

    // -------------------------------------------------------------------------
    // SUITE 9: Notifications Integration API
    // -------------------------------------------------------------------------
    console.log("\n[Suite 9] Notifications Integration API (GET /api/notifications)");

    const notifRes = await request(
      TEST_PORT,
      "GET",
      "/api/notifications?page=1&limit=10",
      undefined,
      ownerCookies
    );
    assert(notifRes.status === 200, "GET /api/notifications returns 200 OK");
    assert(Array.isArray(notifRes.body.data.records), "Notification response has records array");

    const newComplaintNotif = notifRes.body.data.records.find(
      (n: any) => n.type === "NEW_COMPLAINT" && n.actionUrl === `/complaints/${testComplaintId}`
    );
    assert(
      newComplaintNotif !== undefined,
      "Owner received NEW_COMPLAINT notification with correct action URL"
    );

    if (newComplaintNotif) {
      const readRes = await request(
        TEST_PORT,
        "PATCH",
        `/api/notifications/${newComplaintNotif.id}/read`,
        undefined,
        ownerCookies
      );
      assert(readRes.status === 200, "Mark notification as read returns 200 OK");
    }

    // -------------------------------------------------------------------------
    // SUITE 10: Database Teardown & Seed Isolation
    // -------------------------------------------------------------------------
    console.log("\n[Suite 10] Database Teardown & Seed Isolation");

    if (testComplaintId) {
      await prisma.notification.deleteMany({
        where: { actionUrl: `/complaints/${testComplaintId}` },
      });
      await prisma.complaintUpdate.deleteMany({ where: { complaintId: testComplaintId } });
      await prisma.complaint.deleteMany({ where: { id: testComplaintId } });
    }
    if (testAssignmentId) {
      await prisma.bedAssignment.deleteMany({ where: { id: testAssignmentId } });
    }
    if (testMemberId) {
      await prisma.member.deleteMany({ where: { id: testMemberId } });
    }
    await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.AVAILABLE } });

    const remainingComplaints = await prisma.complaint.count();
    const remainingUpdates = await prisma.complaintUpdate.count();
    const remainingMembers = await prisma.member.count();
    const remainingAssignments = await prisma.bedAssignment.count();

    assert(remainingComplaints === 0, "Zero test complaints remain in MySQL");
    assert(remainingUpdates === 0, "Zero test complaint updates remain in MySQL");
    assert(remainingMembers === 0, "Zero test members remain in MySQL");
    assert(remainingAssignments === 0, "Zero test assignments remain in MySQL");

    const availableBeds = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });
    assert(availableBeds === 128, "All 128 beds returned to AVAILABLE status");

  } finally {
    try {
      if (testComplaintId) {
        await prisma.notification.deleteMany({
          where: { actionUrl: `/complaints/${testComplaintId}` },
        });
        await prisma.complaintUpdate.deleteMany({ where: { complaintId: testComplaintId } });
        await prisma.complaint.deleteMany({ where: { id: testComplaintId } });
      }
      if (testAssignmentId) {
        await prisma.bedAssignment.deleteMany({ where: { id: testAssignmentId } });
      }
      if (testMemberId) {
        await prisma.member.deleteMany({ where: { id: testMemberId } });
      }
      await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.AVAILABLE } });
    } catch {
      // Ignored
    }

    await new Promise<void>((resolve) => {
      server.close(() => {
        resolve();
      });
    });
  }

  console.log("\n==================================================================");
  console.log(`  PHASE 7F TEST SUMMARY: ${passedAssertions}/${totalAssertions} PASSED (${Math.round((passedAssertions / totalAssertions) * 100)}%)`);
  console.log("==================================================================\n");

  if (passedAssertions !== totalAssertions) {
    process.exit(1);
  }
}

runPhase7fTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
