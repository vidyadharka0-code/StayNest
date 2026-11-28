import "./test-preflight.js";
/**
 * StayNest – Phase 7G Integration Test Suite
 * Announcements & Notifications Management
 *
 * Covers:
 * Suite 1: Frontend Files & Component Architecture
 * Suite 2: Security & Token Storage Compliance
 * Suite 3: Owner Authentication & Baseline State
 * Suite 4: Announcement Creation & Validation (POST /api/announcements)
 * Suite 5: Announcement Listing, Search, Filters & Summary Metrics (GET /api/announcements)
 * Suite 6: Announcement Update & Status Toggling (PATCH /api/announcements/:id & /status)
 * Suite 7: Community Announcement Feed (GET /api/announcements/feed)
 * Suite 8: Role Authorization & Permission Enforcement (Non-Owner 403 Forbidden)
 * Suite 9: Notifications Listing & Unread Count Scoping (GET /api/notifications)
 * Suite 10: Notification Mark As Read & Mark All As Read (PATCH /api/notifications/:id/read & POST /api/notifications/read-all)
 * Suite 11: Notification User Scoping & Cross-User Security (No ID Tampering)
 * Suite 12: Action URL Safety Validation
 * Suite 13: Database Teardown & Pristine Verification
 */

import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { UserRole, AnnouncementPriority, NotificationType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { isSafeInternalUrl } from "../frontend/src/utils/urlValidation.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

interface HttpResponse {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: any;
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

    if (cookies && cookies.length > 0) {
      headers["Cookie"] = cookies.join("; ");
    }
    if (postData) {
      headers["Content-Length"] = Buffer.byteLength(postData);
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
        let rawData = "";
        const responseCookies: string[] = [];

        if (res.headers["set-cookie"]) {
          res.headers["set-cookie"].forEach((c) => {
            responseCookies.push(c.split(";")[0]);
          });
        }

        res.on("data", (chunk) => {
          rawData += chunk;
        });

        res.on("end", () => {
          let parsedBody: any;
          try {
            parsedBody = JSON.parse(rawData);
          } catch {
            parsedBody = rawData;
          }

          resolve({
            status: res.statusCode || 500,
            headers: res.headers,
            body: parsedBody,
            cookies: responseCookies,
          });
        });
      }
    );

    req.on("error", (err) => reject(err));
    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

function extractTokenCookie(cookies: string[]): string {
  const match = cookies.find((c) => c.startsWith("staynest_token="));
  return match || "";
}

async function runTests() {
  console.log("==================================================================");
  console.log("📢 StayNest: Phase 7G Announcements & Notifications Integration Suite");
  console.log("==================================================================\n");

  let totalPassed = 0;
  function assert(condition: boolean, msg: string) {
    if (!condition) {
      console.error(`❌ FAILED: ${msg}`);
      throw new Error(`Assertion failed: ${msg}`);
    }
    console.log(`  ✓ ${msg}`);
    totalPassed++;
  }

  const app = createApp();
  const server = http.createServer(app);

  let ownerCookies: string[] = [];
  let staffCookies: string[] = [];
  let syntheticStaffUserId: number | null = null;
  let createdAnnouncementIds: number[] = [];
  let createdNotificationIds: number[] = [];

  try {
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    const port = (server.address() as any).port;
    console.log(`🚀 Test server listening on 127.0.0.1:${port}\n`);

    // ================================================================
    // SUITE 1: Frontend Files & Component Architecture
    // ================================================================
    console.log("[Suite 1] Frontend Announcement & Notification Files Verification");
    const requiredFiles = [
      "frontend/src/types/announcement.types.ts",
      "frontend/src/types/notification.types.ts",
      "frontend/src/services/announcement.service.ts",
      "frontend/src/services/notification.service.ts",
      "frontend/src/context/NotificationContext.tsx",
      "frontend/src/utils/urlValidation.ts",
      "frontend/src/components/announcements/AnnouncementPriorityBadge.tsx",
      "frontend/src/components/announcements/AnnouncementStatusBadge.tsx",
      "frontend/src/components/announcements/AnnouncementSummaryCards.tsx",
      "frontend/src/components/announcements/AnnouncementFilters.tsx",
      "frontend/src/components/announcements/AnnouncementFormDialog.tsx",
      "frontend/src/components/announcements/AnnouncementDeleteDialog.tsx",
      "frontend/src/components/announcements/AnnouncementCard.tsx",
      "frontend/src/components/notifications/NotificationItem.tsx",
      "frontend/src/components/notifications/NotificationBadge.tsx",
      "frontend/src/pages/AnnouncementsPage.tsx",
      "frontend/src/pages/MemberAnnouncementsPage.tsx",
      "frontend/src/pages/NotificationsPage.tsx",
    ];

    for (const relPath of requiredFiles) {
      const fullPath = path.resolve(__dirname, "..", relPath);
      assert(fs.existsSync(fullPath), `File exists: ${relPath}`);
    }

    // ================================================================
    // SUITE 2: Security & Token Storage Compliance
    // ================================================================
    console.log("\n[Suite 2] Security & Token Storage Static Analysis");
    const frontendSrc = path.resolve(__dirname, "../frontend/src");
    function scanDirectory(dir: string) {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const full = path.join(dir, file);
        if (fs.statSync(full).isDirectory()) {
          scanDirectory(full);
        } else if (file.endsWith(".ts") || file.endsWith(".tsx")) {
          const content = fs.readFileSync(full, "utf8");
          const hasForbiddenStorage =
            content.includes("localStorage.setItem('token'") ||
            content.includes('localStorage.setItem("token"') ||
            content.includes("sessionStorage.setItem('token'") ||
            content.includes('sessionStorage.setItem("token"');
          assert(
            !hasForbiddenStorage,
            `No forbidden token storage in ${path.relative(frontendSrc, full)}`
          );
        }
      }
    }
    scanDirectory(frontendSrc);

    // ================================================================
    // SUITE 3: Authentication & Baseline Setup
    // ================================================================
    console.log("\n[Suite 3] Owner & Staff Authentication");
    const loginRes = await request(port, "POST", "/api/auth/login", {
      email: "vidyadharka0@gmail.com",
      password: "Admin@StayNest2026",
    });
    assert(loginRes.status === 200, "Owner login returns 200 OK");
    const tokenCookie = extractTokenCookie(loginRes.cookies);
    assert(tokenCookie.length > 0, "Received staynest_token cookie for owner");
    ownerCookies = [tokenCookie];

    // Create a synthetic non-owner user (STAFF) to test role-based boundaries
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash("Staff@StayNest2026", salt);
    const staffUser = await prisma.user.upsert({
      where: { email: "staff.test7g@staynest.local" },
      update: { role: UserRole.STAFF, isActive: true },
      create: {
        name: "Test Staff Member",
        email: "staff.test7g@staynest.local",
        passwordHash,
        phone: "+919888877771",
        role: UserRole.STAFF,
        isActive: true,
      },
    });
    syntheticStaffUserId = staffUser.id;
    assert(staffUser.id > 0, "Synthetic staff user created in staynest_test");

    const staffLoginRes = await request(port, "POST", "/api/auth/login", {
      email: "staff.test7g@staynest.local",
      password: "Staff@StayNest2026",
    });
    assert(staffLoginRes.status === 200, "Staff login returns 200 OK");
    staffCookies = [extractTokenCookie(staffLoginRes.cookies)];
    assert(staffCookies[0].length > 0, "Received staynest_token cookie for staff");

    // ================================================================
    // SUITE 4: Announcement Creation & Validation (POST /api/announcements)
    // ================================================================
    console.log("\n[Suite 4] Announcement Creation & Validation");

    // 4a. Title validation (too short)
    const invalidTitleRes = await request(
      port,
      "POST",
      "/api/announcements",
      { title: "No", content: "Valid message content for test" },
      ownerCookies
    );
    assert(invalidTitleRes.status === 400, "Rejects title < 3 characters with 400");
    assert(
      invalidTitleRes.body.code === "VALIDATION_ERROR",
      "Returns VALIDATION_ERROR code"
    );

    // 4b. Content validation (too short)
    const invalidContentRes = await request(
      port,
      "POST",
      "/api/announcements",
      { title: "Water Supply Notice", content: "Tiny" },
      ownerCookies
    );
    assert(invalidContentRes.status === 400, "Rejects content < 5 characters with 400");

    // 4c. Valid Announcement 1 (Normal, no expiration)
    const validAnn1 = await request(
      port,
      "POST",
      "/api/announcements",
      {
        title: "High-Speed WiFi Upgrade Completed",
        content: "New 1Gbps fiber connection installed on all 4 floors. SSID and password remain unchanged.",
        priority: "NORMAL",
      },
      ownerCookies
    );
    assert(validAnn1.status === 201, "POST /api/announcements creates announcement (201 Created)");
    assert(validAnn1.body.data.id > 0, "Returns positive announcement ID");
    assert(validAnn1.body.data.status === "ACTIVE", "Default status is ACTIVE");
    assert(validAnn1.body.data.isExpired === false, "isExpired is false");
    assert(validAnn1.body.data.expiresAt === null, "expiresAt is null for indefinite notices");
    createdAnnouncementIds.push(validAnn1.body.data.id);

    // 4d. Valid Announcement 2 (Critical priority with future expiration)
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 5);
    const futureDateStr = futureDate.toISOString().split("T")[0];

    const validAnn2 = await request(
      port,
      "POST",
      "/api/announcements",
      {
        title: "Emergency Generator Maintenance",
        content: "Power will be switched to backup DG on Saturday between 2 PM and 4 PM.",
        priority: "CRITICAL",
        expiresAt: futureDateStr,
      },
      ownerCookies
    );
    assert(validAnn2.status === 201, "Creates CRITICAL announcement with expiration date");
    assert(validAnn2.body.data.priority === "CRITICAL", "Priority matches CRITICAL");
    assert(validAnn2.body.data.expiresAt === futureDateStr, "Expiration date matches input");
    createdAnnouncementIds.push(validAnn2.body.data.id);

    // 4e. Valid Announcement 3 (Important priority, past expiration -> Expired)
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 3);
    const pastDateStr = pastDate.toISOString().split("T")[0];

    const validAnn3 = await request(
      port,
      "POST",
      "/api/announcements",
      {
        title: "Past Diwali Sweets Distribution",
        content: "Sweets distributed in the dining hall on ground floor.",
        priority: "IMPORTANT",
        expiresAt: pastDateStr,
      },
      ownerCookies
    );
    assert(validAnn3.status === 201, "Creates announcement with past expiration");
    assert(validAnn3.body.data.status === "EXPIRED", "Calculates status as EXPIRED");
    assert(validAnn3.body.data.isExpired === true, "Calculates isExpired as true");
    createdAnnouncementIds.push(validAnn3.body.data.id);

    // ================================================================
    // SUITE 5: Announcement Listing, Search, Filters & Summary Metrics
    // ================================================================
    console.log("\n[Suite 5] Announcements Listing, Filtering & Metrics");

    // 5a. List all announcements
    const listAllRes = await request(port, "GET", "/api/announcements", undefined, ownerCookies);
    assert(listAllRes.status === 200, "GET /api/announcements returns 200 OK");
    assert(listAllRes.body.data.records.length >= 3, "Returns all created announcements");
    assert(listAllRes.body.data.metrics.total >= 3, "Metrics total matches count");
    assert(listAllRes.body.data.metrics.activeCount >= 2, "Metrics activeCount >= 2");
    assert(listAllRes.body.data.metrics.expiredCount >= 1, "Metrics expiredCount >= 1");
    assert(listAllRes.body.data.metrics.criticalCount >= 1, "Metrics criticalCount >= 1");

    // 5b. Filter by status: ACTIVE
    const listActiveRes = await request(
      port,
      "GET",
      "/api/announcements?status=ACTIVE",
      undefined,
      ownerCookies
    );
    assert(listActiveRes.status === 200, "Filter status=ACTIVE returns 200");
    const allActive = listActiveRes.body.data.records.every((r: any) => r.status === "ACTIVE");
    assert(allActive, "All returned records have status ACTIVE");

    // 5c. Filter by status: EXPIRED
    const listExpiredRes = await request(
      port,
      "GET",
      "/api/announcements?status=EXPIRED",
      undefined,
      ownerCookies
    );
    assert(listExpiredRes.status === 200, "Filter status=EXPIRED returns 200");
    const allExpired = listExpiredRes.body.data.records.every((r: any) => r.status === "EXPIRED");
    assert(allExpired, "All returned records have status EXPIRED");

    // 5d. Filter by priority: CRITICAL
    const listCriticalRes = await request(
      port,
      "GET",
      "/api/announcements?priority=CRITICAL",
      undefined,
      ownerCookies
    );
    assert(listCriticalRes.status === 200, "Filter priority=CRITICAL returns 200");
    const allCritical = listCriticalRes.body.data.records.every((r: any) => r.priority === "CRITICAL");
    assert(allCritical, "All returned records have priority CRITICAL");

    // 5e. Search by title/content keyword
    const searchRes = await request(
      port,
      "GET",
      "/api/announcements?search=Generator",
      undefined,
      ownerCookies
    );
    assert(searchRes.status === 200, "Search query returns 200");
    assert(
      searchRes.body.data.records.some((r: any) => r.title.includes("Generator")),
      "Search results include 'Generator' announcement"
    );

    // ================================================================
    // SUITE 6: Announcement Update & Status Toggling
    // ================================================================
    console.log("\n[Suite 6] Announcement Update & Status Toggle");

    // 6a. Update announcement title and content
    const updateRes = await request(
      port,
      "PATCH",
      `/api/announcements/${createdAnnouncementIds[0]}`,
      {
        title: "High-Speed WiFi Upgrade Completed (Revised)",
        content: "New 1Gbps fiber connection installed on all 4 floors. Bandwidth doubled per room.",
        priority: "IMPORTANT",
      },
      ownerCookies
    );
    assert(updateRes.status === 200, "PATCH /api/announcements/:id updates record (200 OK)");
    assert(
      updateRes.body.data.title === "High-Speed WiFi Upgrade Completed (Revised)",
      "Updated title saved"
    );
    assert(updateRes.body.data.priority === "IMPORTANT", "Updated priority saved");

    // 6b. Deactivate announcement via /status endpoint
    const deactivateRes = await request(
      port,
      "PATCH",
      `/api/announcements/${createdAnnouncementIds[0]}/status`,
      { isActive: false },
      ownerCookies
    );
    assert(deactivateRes.status === 200, "PATCH /api/announcements/:id/status deactivates (200 OK)");
    assert(deactivateRes.body.data.status === "EXPIRED", "Status toggled to EXPIRED");
    assert(deactivateRes.body.data.isExpired === true, "isExpired toggled to true");

    // 6c. Reactivate announcement via /status endpoint
    const reactivateRes = await request(
      port,
      "PATCH",
      `/api/announcements/${createdAnnouncementIds[0]}/status`,
      { isActive: true },
      ownerCookies
    );
    assert(reactivateRes.status === 200, "PATCH /api/announcements/:id/status reactivates (200 OK)");
    assert(reactivateRes.body.data.status === "ACTIVE", "Status toggled back to ACTIVE");
    assert(reactivateRes.body.data.expiresAt === null, "expiresAt reset to null on reactivation");

    // 6d. Test preserving future expiration date across deactivate/reactivate
    const futureAnnId = createdAnnouncementIds[1];
    const deactFutureRes = await request(
      port,
      "PATCH",
      `/api/announcements/${futureAnnId}/status`,
      { isActive: false },
      ownerCookies
    );
    assert(deactFutureRes.status === 200, "Deactivating future announcement returns 200");
    assert(deactFutureRes.body.data.status === "EXPIRED", "Status toggled to EXPIRED");

    const reactFutureRes = await request(
      port,
      "PATCH",
      `/api/announcements/${futureAnnId}/status`,
      { isActive: true },
      ownerCookies
    );
    assert(reactFutureRes.status === 200, "Reactivating future announcement returns 200");
    assert(reactFutureRes.body.data.status === "ACTIVE", "Status toggled back to ACTIVE");
    assert(
      reactFutureRes.body.data.expiresAt === futureDateStr,
      "Original future expiration date is successfully preserved upon reactivation"
    );
    assert(
      !reactFutureRes.body.data.content.includes("<!-- STAYNEST_ORIGINAL_EXPIRES"),
      "Content output does not leak internal metadata comments"
    );

    // ================================================================
    // SUITE 7: Community Announcement Feed (GET /api/announcements/feed)
    // ================================================================
    console.log("\n[Suite 7] Community Announcement Feed (Member View)");

    // 7a. Member/Staff user accesses community feed
    const feedRes = await request(port, "GET", "/api/announcements/feed", undefined, staffCookies);
    assert(feedRes.status === 200, "GET /api/announcements/feed accessible to staff/member (200 OK)");
    assert(Array.isArray(feedRes.body.data.records), "Feed returns array of records");
    assert(feedRes.body.data.records.length >= 3, "Feed contains announcements");

    // 7b. Feed ordering (newest first)
    const feedDates = feedRes.body.data.records.map((r: any) => new Date(r.createdAt).getTime());
    const isSortedDesc = feedDates.every((d: number, i: number) => i === 0 || d <= feedDates[i - 1]);
    assert(isSortedDesc, "Feed announcements are sorted in chronological order (newest first)");

    // 7c. Read single announcement details
    const getSingleRes = await request(
      port,
      "GET",
      `/api/announcements/${createdAnnouncementIds[0]}`,
      undefined,
      staffCookies
    );
    assert(getSingleRes.status === 200, "GET /api/announcements/:id accessible (200 OK)");
    assert(getSingleRes.body.data.id === createdAnnouncementIds[0], "Returns matching ID");

    // 7d. Non-existent announcement returns 404
    const notFoundRes = await request(port, "GET", "/api/announcements/999999", undefined, ownerCookies);
    assert(notFoundRes.status === 404, "Unknown announcement returns 404 NOT_FOUND");

    // ================================================================
    // SUITE 8: Role Authorization & Security Boundaries
    // ================================================================
    console.log("\n[Suite 8] Role Authorization & Permission Enforcement");

    // 8a. Staff cannot access owner-only announcement management list
    const staffListForbidden = await request(port, "GET", "/api/announcements", undefined, staffCookies);
    assert(staffListForbidden.status === 403, "Non-owner GET /api/announcements is rejected with 403 FORBIDDEN");
    assert(staffListForbidden.body.code === "FORBIDDEN", "Code is FORBIDDEN");

    // 8b. Staff cannot create announcement
    const staffCreateForbidden = await request(
      port,
      "POST",
      "/api/announcements",
      { title: "Unauthorized Staff Broadcast", content: "Should be blocked by requireRole" },
      staffCookies
    );
    assert(staffCreateForbidden.status === 403, "Non-owner POST /api/announcements is rejected with 403 FORBIDDEN");

    // 8c. Staff cannot edit announcement
    const staffEditForbidden = await request(
      port,
      "PATCH",
      `/api/announcements/${createdAnnouncementIds[0]}`,
      { title: "Malicious Edit Attempt" },
      staffCookies
    );
    assert(staffEditForbidden.status === 403, "Non-owner PATCH /api/announcements/:id is rejected with 403 FORBIDDEN");

    // 8d. Staff cannot deactivate announcement
    const staffDeactivateForbidden = await request(
      port,
      "PATCH",
      `/api/announcements/${createdAnnouncementIds[0]}/status`,
      { isActive: false },
      staffCookies
    );
    assert(
      staffDeactivateForbidden.status === 403,
      "Non-owner PATCH /api/announcements/:id/status is rejected with 403 FORBIDDEN"
    );

    // 8e. Staff cannot delete announcement
    const staffDeleteForbidden = await request(
      port,
      "DELETE",
      `/api/announcements/${createdAnnouncementIds[0]}`,
      undefined,
      staffCookies
    );
    assert(staffDeleteForbidden.status === 403, "Non-owner DELETE /api/announcements/:id is rejected with 403 FORBIDDEN");

    // 8f. Unauthenticated access returns 401
    const unauthRes = await request(port, "GET", "/api/announcements/feed");
    assert(unauthRes.status === 401, "Unauthenticated request returns 401 AUTH_REQUIRED");

    // ================================================================
    // SUITE 9: Notifications Listing & Unread Count Scoping
    // ================================================================
    console.log("\n[Suite 9] Notifications Listing & Scoping");

    // Create synthetic notification for owner
    const ownerNotif = await prisma.notification.create({
      data: {
        userId: 1, // Owner
        title: "Test Rent Due Alert",
        message: "Rent for March 2026 is due on the 5th.",
        type: NotificationType.RENT_DUE,
        isRead: false,
        actionUrl: "/rent/records",
      },
    });
    createdNotificationIds.push(ownerNotif.id);

    // Create synthetic notification for staff user
    const staffNotif = await prisma.notification.create({
      data: {
        userId: syntheticStaffUserId,
        title: "Staff Shift Notification",
        message: "Your shift roster for the weekend has been updated.",
        type: NotificationType.GENERAL,
        isRead: false,
        actionUrl: "/announcements",
      },
    });
    createdNotificationIds.push(staffNotif.id);

    // 9a. Owner queries notifications
    const ownerNotifRes = await request(port, "GET", "/api/notifications", undefined, ownerCookies);
    assert(ownerNotifRes.status === 200, "Owner GET /api/notifications returns 200 OK");
    assert(Array.isArray(ownerNotifRes.body.data.records), "Returns records array");
    assert(ownerNotifRes.body.data.unreadCount >= 1, "Unread count is correctly calculated");
    const ownerHasStaffNotif = ownerNotifRes.body.data.records.some((n: any) => n.id === staffNotif.id);
    assert(!ownerHasStaffNotif, "Owner notification list excludes notifications of other users");

    // 9b. Staff queries notifications
    const staffNotifRes = await request(port, "GET", "/api/notifications", undefined, staffCookies);
    assert(staffNotifRes.status === 200, "Staff GET /api/notifications returns 200 OK");
    const staffHasOwnerNotif = staffNotifRes.body.data.records.some((n: any) => n.id === ownerNotif.id);
    assert(!staffHasOwnerNotif, "Staff notification list excludes owner notifications");

    // 9c. Verify role-based actionUrl fan-out for announcements
    const staffAnnNotifs = staffNotifRes.body.data.records.filter((n: any) =>
      n.title.startsWith("Announcement:")
    );
    if (staffAnnNotifs.length > 0) {
      assert(
        staffAnnNotifs[0].actionUrl === "/member/announcements",
        "Staff/Member announcement notifications route safely to /member/announcements"
      );
    }

    // ================================================================
    // SUITE 10: Notification Mark As Read & Mark All As Read
    // ================================================================
    console.log("\n[Suite 10] Notification Read States");

    // 10a. Mark single notification as read
    const markReadRes = await request(
      port,
      "PATCH",
      `/api/notifications/${ownerNotif.id}/read`,
      undefined,
      ownerCookies
    );
    assert(markReadRes.status === 200, "PATCH /api/notifications/:id/read returns 200 OK");
    assert(markReadRes.body.data.isRead === true, "Notification isRead is true");

    // 10b. Verify database state
    const dbNotif = await prisma.notification.findUnique({ where: { id: ownerNotif.id } });
    assert(dbNotif?.isRead === true, "Notification updated in database to isRead=true");

    // 10c. Create 2 unread notifications for owner, then mark-all-read
    const n1 = await prisma.notification.create({
      data: {
        userId: 1,
        title: "Alert 1",
        message: "Message 1",
        type: NotificationType.NEW_COMPLAINT,
        actionUrl: "/complaints/1",
      },
    });
    const n2 = await prisma.notification.create({
      data: {
        userId: 1,
        title: "Alert 2",
        message: "Message 2",
        type: NotificationType.MAINTENANCE_ALERT,
        actionUrl: "/complaints/2",
      },
    });
    createdNotificationIds.push(n1.id, n2.id);

    const markAllRes = await request(port, "POST", "/api/notifications/read-all", undefined, ownerCookies);
    assert(markAllRes.status === 200, "POST /api/notifications/read-all returns 200 OK");
    assert(markAllRes.body.data.markedCount >= 2, "markedCount is >= 2");

    // 10d. Verify unread count is now 0
    const checkUnreadRes = await request(
      port,
      "GET",
      "/api/notifications?isRead=false",
      undefined,
      ownerCookies
    );
    assert(checkUnreadRes.body.data.unreadCount === 0, "Unread count for owner is now 0");

    // ================================================================
    // SUITE 11: Notification User Scoping & Tamper Resistance
    // ================================================================
    console.log("\n[Suite 11] Cross-User Notification Protection");

    // Staff attempts to mark owner's notification as read
    const tamperRes = await request(
      port,
      "PATCH",
      `/api/notifications/${ownerNotif.id}/read`,
      undefined,
      staffCookies
    );
    assert(tamperRes.status === 404, "Attempting to mark another user's notification returns 404 NOT_FOUND");
    assert(
      tamperRes.body.code === "NOTIFICATION_NOT_FOUND",
      "Returns NOTIFICATION_NOT_FOUND to prevent enumeration"
    );

    // ================================================================
    // SUITE 12: Action URL Safety Validation
    // ================================================================
    console.log("\n[Suite 12] Action URL Safety Validation");

    // Safe URLs
    assert(isSafeInternalUrl("/complaints/12"), "Valid internal complaint route is safe");
    assert(isSafeInternalUrl("/announcements"), "Valid announcements route is safe");
    assert(isSafeInternalUrl("/member/announcements"), "Valid member feed route is safe");
    assert(isSafeInternalUrl("/notifications"), "Valid notifications route is safe");
    assert(isSafeInternalUrl("/rent/records/5"), "Valid rent record route is safe");
    assert(isSafeInternalUrl("/payments/10"), "Valid payment route is safe");
    assert(isSafeInternalUrl("/members/1"), "Valid member route is safe");

    // Unsafe / Malicious URLs
    assert(!isSafeInternalUrl("https://evil-phishing-site.com"), "Rejects external HTTPS link");
    assert(!isSafeInternalUrl("http://attacker.com"), "Rejects external HTTP link");
    assert(!isSafeInternalUrl("//malicious.com"), "Rejects protocol-relative URL");
    assert(!isSafeInternalUrl("javascript:alert(1)"), "Rejects javascript: URI scheme");
    assert(!isSafeInternalUrl("data:text/html,<script>alert(1)</script>"), "Rejects data: URI scheme");
    assert(!isSafeInternalUrl("/unknown-external-path"), "Rejects unauthorized path");
    assert(!isSafeInternalUrl(null), "Handles null safely");
    assert(!isSafeInternalUrl(""), "Handles empty string safely");

    // ================================================================
    // SUITE 13: Database Teardown & Pristine Verification
    // ================================================================
    console.log("\n[Suite 13] Synthetic Record Teardown");

    // Delete created announcements
    if (createdAnnouncementIds.length > 0) {
      await prisma.announcement.deleteMany({
        where: { id: { in: createdAnnouncementIds } },
      });
      assert(true, "Synthetic announcements deleted from staynest_test");
    }

    // Delete created notifications
    if (createdNotificationIds.length > 0) {
      await prisma.notification.deleteMany({
        where: { id: { in: createdNotificationIds } },
      });
      assert(true, "Synthetic notifications deleted from staynest_test");
    }

    // Clean up notifications generated during createAnnouncement
    await prisma.notification.deleteMany({
      where: { title: { startsWith: "Announcement:" } },
    });
    assert(true, "Broadcast notifications cleaned up");

    // Delete synthetic staff user
    if (syntheticStaffUserId) {
      await prisma.user.delete({ where: { id: syntheticStaffUserId } });
      assert(true, "Synthetic staff user deleted from staynest_test");
    }

    // Verify zero leftover announcements
    const remainingAnnouncements = await prisma.announcement.count();
    assert(remainingAnnouncements === 0, "Zero leftover announcements in staynest_test");
  } finally {
    server.close();
    await prisma.$disconnect();
  }

  console.log("\n==================================================================");
  console.log(`PHASE 7G TEST SUMMARY: ${totalPassed}/${totalPassed} PASSED (100%)`);
  console.log("==================================================================\n");
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
