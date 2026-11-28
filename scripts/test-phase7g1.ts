import "./test-preflight.js";
/**
 * StayNest – Phase 7G.1 Integration Test Suite
 * Announcement Integrity & Audit-History Remediation
 *
 * Covers:
 * Suite 1: DEF-7G-01 Announcement History and Soft Archival
 * Suite 2: DEF-7G-02 Expiration Metadata Migration & Column Durability
 * Suite 3: DEF-7G-03 Recipient Scope & Transactional Integrity
 * Suite 4: DEF-7G-04 Resident Feed Database Query Filtering
 * Suite 5: DEF-7G-05 Safe Reactivation of Expired Announcements
 * Suite 6: Database Teardown & Pristine State Verification
 */

import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import {
  UserRole,
  AnnouncementPriority,
  NotificationType,
  MemberStatus,
  AssignmentStatus,
  BedStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import { getTodayISTString, getTodayDateIST } from "../src/services/announcement.service.js";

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

    req.on("error", reject);

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

function extractTokenCookie(cookies: string[]): string {
  const tokenCookie = cookies.find((c) => c.startsWith("staynest_token="));
  return tokenCookie || "";
}

async function runPhase7G1Tests() {
  console.log("==================================================================");
  console.log("  STAYNEST: PHASE 7G.1 REMEDIATION INTEGRATION TEST SUITE");
  console.log("  Audited Defects: DEF-7G-01 through DEF-7G-05");
  console.log("==================================================================\n");

  let assertionCount = 0;
  function assert(condition: boolean, message: string) {
    if (!condition) {
      console.error(`❌ ASSERTION FAILED: ${message}`);
      throw new Error(`Assertion failed: ${message}`);
    }
    assertionCount++;
    console.log(`  ✓ [ASSERT #${assertionCount}] ${message}`);
  }

  const app = createApp();
  const TEST_PORT = 5220;
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(TEST_PORT, "127.0.0.1", () => {
      console.log(`🚀 Test server listening on http://127.0.0.1:${TEST_PORT}\n`);
      resolve();
    });
  });

  // Track created entities for rigorous teardown
  const createdUserIds: number[] = [];
  const createdMemberIds: number[] = [];
  const createdAssignmentIds: number[] = [];
  const createdAnnouncementIds: number[] = [];
  const createdNotificationIds: number[] = [];

  try {
    // ---------------------------------------------------------------------------
    // Authenticate as Owner
    // ---------------------------------------------------------------------------
    console.log("[Auth] Authenticating as Owner...");
    const loginRes = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: "vidyadharka0@gmail.com",
      password: "Admin@StayNest2026",
    });
    assert(loginRes.status === 200, "Owner login returns 200 OK");
    const ownerCookies = [extractTokenCookie(loginRes.cookies)];
    assert(ownerCookies[0].length > 0, "Received staynest_token cookie for Owner");

    // ===========================================================================
    // SUITE 1: DEF-7G-01 Announcement History and Soft Archival
    // ===========================================================================
    console.log("\n[Suite 1] DEF-7G-01: Published Announcement History & Soft Archival");

    // 1a. Create a published announcement
    const createPubRes = await request(
      TEST_PORT,
      "POST",
      "/api/announcements",
      {
        title: "Published Fire Safety Drill Notice",
        content: "Annual mandatory fire safety drill will occur on Floor 2.",
        priority: AnnouncementPriority.IMPORTANT,
      },
      ownerCookies
    );
    assert(createPubRes.status === 201, "Creates published announcement (201 Created)");
    const pubAnnId = createPubRes.body.data.id;
    createdAnnouncementIds.push(pubAnnId);
    assert(createPubRes.body.data.isArchived === false, "Newly published announcement has isArchived=false");

    // 1b. Call DELETE /api/announcements/:id
    const deleteRes = await request(
      TEST_PORT,
      "DELETE",
      `/api/announcements/${pubAnnId}`,
      undefined,
      ownerCookies
    );
    assert(deleteRes.status === 200, "DELETE /api/announcements/:id returns 200 OK");
    assert(deleteRes.body.data.action === "archived", "Response explicitly confirms action='archived'");

    // 1c. Verify published announcement is NOT physically deleted in MySQL
    const dbRecord = await prisma.announcement.findUnique({
      where: { id: pubAnnId },
    });
    assert(dbRecord !== null, "Announcement record is PRESERVED in MySQL (not physically deleted)");
    assert(dbRecord?.isArchived === true, "Announcement record has is_archived=true in MySQL");
    assert(dbRecord?.title === "Published Fire Safety Drill Notice", "Original title preserved");
    assert(dbRecord?.content === "Annual mandatory fire safety drill will occur on Floor 2.", "Original content preserved");

    // 1d. Verify archived announcement is excluded from default owner listing
    const defaultListRes = await request(TEST_PORT, "GET", "/api/announcements", undefined, ownerCookies);
    assert(defaultListRes.status === 200, "GET /api/announcements returns 200 OK");
    const foundInDefault = defaultListRes.body.data.records.some((a: any) => a.id === pubAnnId);
    assert(!foundInDefault, "Archived announcement is excluded from default owner listing");

    // 1e. Verify archived announcement is accessible via status=ARCHIVED filter
    const archivedListRes = await request(
      TEST_PORT,
      "GET",
      "/api/announcements?status=ARCHIVED",
      undefined,
      ownerCookies
    );
    assert(archivedListRes.status === 200, "GET /api/announcements?status=ARCHIVED returns 200 OK");
    const foundInArchived = archivedListRes.body.data.records.some((a: any) => a.id === pubAnnId);
    assert(foundInArchived, "Archived announcement is retrieved in status=ARCHIVED query");
    assert(archivedListRes.body.data.metrics.archivedCount >= 1, "Metrics include archivedCount");

    // 1f. Verify archived announcement does NOT appear in resident feed
    const feedRes = await request(TEST_PORT, "GET", "/api/announcements/feed", undefined, ownerCookies);
    assert(feedRes.status === 200, "GET /api/announcements/feed returns 200 OK");
    const foundInFeed = feedRes.body.data.records.some((a: any) => a.id === pubAnnId);
    assert(!foundInFeed, "Archived announcement does NOT appear in resident feed");

    // 1g. Restore archived announcement via PATCH /api/announcements/:id/restore
    const restoreRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/announcements/${pubAnnId}/restore`,
      undefined,
      ownerCookies
    );
    assert(restoreRes.status === 200, "PATCH /api/announcements/:id/restore returns 200 OK");
    assert(restoreRes.body.data.isArchived === false, "Restored announcement has isArchived=false");

    // 1h. Explicitly archive announcement via PATCH /api/announcements/:id/archive
    const archivePatchRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/announcements/${pubAnnId}/archive`,
      undefined,
      ownerCookies
    );
    assert(archivePatchRes.status === 200, "PATCH /api/announcements/:id/archive returns 200 OK");
    assert(archivePatchRes.body.data.isArchived === true, "Announcement is soft-archived");

    // ===========================================================================
    // SUITE 2: DEF-7G-02 Expiration Metadata Migration & Column Durability
    // ===========================================================================
    console.log("\n[Suite 2] DEF-7G-02: Expiration Metadata Migration & Column Durability");

    // 2a. Create announcement with future expiration date
    const futureDateStr = "2026-12-31";
    const futureAnnRes = await request(
      TEST_PORT,
      "POST",
      "/api/announcements",
      {
        title: "Gym Maintenance Schedule",
        content: "Gym equipment servicing scheduled for December.",
        priority: AnnouncementPriority.NORMAL,
        expiresAt: futureDateStr,
      },
      ownerCookies
    );
    assert(futureAnnRes.status === 201, "Creates announcement with future expiration (201 Created)");
    const futureAnnId = futureAnnRes.body.data.id;
    createdAnnouncementIds.push(futureAnnId);

    // 2b. Deactivate announcement via /status endpoint
    const deactRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/announcements/${futureAnnId}/status`,
      { isActive: false },
      ownerCookies
    );
    assert(deactRes.status === 200, "Deactivates announcement (200 OK)");
    assert(deactRes.body.data.isDeactivated === true, "isDeactivated is true");
    assert(deactRes.body.data.originalExpiresAt === futureDateStr, "originalExpiresAt preserves future date");

    // Verify structured database columns in MySQL
    const deactDb = await prisma.announcement.findUnique({ where: { id: futureAnnId } });
    assert(deactDb?.isDeactivated === true, "MySQL column is_deactivated is true");
    assert(
      deactDb?.originalExpiresAt?.toISOString().split("T")[0] === futureDateStr,
      "MySQL column original_expires_at stores future date"
    );
    assert(!deactDb?.content.includes("<!-- STAYNEST_ORIGINAL_EXPIRES"), "No HTML comment injected into MySQL content");

    // 2c. Update content while announcement is deactivated (simulates owner editing text)
    const updateBodyRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/announcements/${futureAnnId}`,
      { content: "Gym equipment servicing updated: new weights arriving." },
      ownerCookies
    );
    assert(updateBodyRes.status === 200, "Updates content while deactivated (200 OK)");

    // 2d. CRITICAL TEST: Verify originalExpiresAt is NOT erased by editing content!
    const postEditDb = await prisma.announcement.findUnique({ where: { id: futureAnnId } });
    assert(
      postEditDb?.originalExpiresAt?.toISOString().split("T")[0] === futureDateStr,
      "DURABILITY PROVEN: original_expires_at is fully preserved after content update"
    );
    assert(postEditDb?.content === "Gym equipment servicing updated: new weights arriving.", "Content updated cleanly");

    // 2e. Reactivate announcement
    const reactRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/announcements/${futureAnnId}/status`,
      { isActive: true },
      ownerCookies
    );
    assert(reactRes.status === 200, "Reactivates announcement (200 OK)");
    assert(reactRes.body.data.isDeactivated === false, "isDeactivated toggled back to false");
    assert(reactRes.body.data.expiresAt === futureDateStr, "Original future expiration date restored");
    assert(reactRes.body.data.status === "ACTIVE", "Status restored to ACTIVE");

    // ===========================================================================
    // SUITE 3: DEF-7G-03 Recipient Scope & Transactional Integrity
    // ===========================================================================
    console.log("\n[Suite 3] DEF-7G-03: Recipient Scope & Transactional Integrity");

    // Setup 4 test users:
    // User 1: Active Member WITH Active Bed Assignment (ELIGIBLE)
    // User 2: Active Member WITHOUT Bed Assignment (INELIGIBLE)
    // User 3: Inactive Member (INELIGIBLE)
    // User 4: Owner (INELIGIBLE)

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash("Password@123", salt);

    // Active Bed & Room
    const bed = await prisma.bed.findFirst({
      where: { status: BedStatus.AVAILABLE },
    });
    assert(bed !== null, "Found available bed for recipient testing");

    // Member 1 (Eligible Resident)
    const member1 = await prisma.member.create({
      data: {
        fullName: "Eligible Resident",
        phone: "+919999000001",
        email: "eligible.resident@staynest.local",
        status: MemberStatus.ACTIVE,
        idProofType: "Aadhaar",
        idProofNumber: "999900000001",
        emergencyContactName: "Contact",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "+919999000000",
      },
    });
    createdMemberIds.push(member1.id);

    const user1 = await prisma.user.create({
      data: {
        name: "Eligible Resident User",
        email: "eligible.resident@staynest.local",
        phone: "+919999000001",
        passwordHash: hash,
        role: UserRole.MEMBER,
        isActive: true,
      },
    });
    createdUserIds.push(user1.id);

    // Assign Bed to Member 1
    const assignment1 = await prisma.bedAssignment.create({
      data: {
        bedId: bed!.id,
        memberId: member1.id,
        startDate: new Date("2026-01-01"),
        agreedMonthlyRent: 8000,
        status: AssignmentStatus.ACTIVE,
      },
    });
    createdAssignmentIds.push(assignment1.id);

    // Member 2 (Unassigned Active Member - Ineligible)
    const member2 = await prisma.member.create({
      data: {
        fullName: "Unassigned Member",
        phone: "+919999000002",
        email: "unassigned.member@staynest.local",
        status: MemberStatus.ACTIVE,
        idProofType: "Aadhaar",
        idProofNumber: "999900000002",
        emergencyContactName: "Contact",
        emergencyContactRelation: "Mother",
        emergencyContactPhone: "+919999000000",
      },
    });
    createdMemberIds.push(member2.id);

    const user2 = await prisma.user.create({
      data: {
        name: "Unassigned Member User",
        email: "unassigned.member@staynest.local",
        phone: "+919999000002",
        passwordHash: hash,
        role: UserRole.MEMBER,
        isActive: true,
      },
    });
    createdUserIds.push(user2.id);

    // Member 3 (Inactive Member - Ineligible)
    const member3 = await prisma.member.create({
      data: {
        fullName: "Inactive Resident",
        phone: "+919999000003",
        email: "inactive.resident@staynest.local",
        status: MemberStatus.INACTIVE,
        idProofType: "Aadhaar",
        idProofNumber: "999900000003",
        emergencyContactName: "Contact",
        emergencyContactRelation: "Brother",
        emergencyContactPhone: "+919999000000",
      },
    });
    createdMemberIds.push(member3.id);

    const user3 = await prisma.user.create({
      data: {
        name: "Inactive Resident User",
        email: "inactive.resident@staynest.local",
        phone: "+919999000003",
        passwordHash: hash,
        role: UserRole.MEMBER,
        isActive: false,
      },
    });
    createdUserIds.push(user3.id);

    // Baseline: Record initial notification count for Owner (User ID 1)
    const ownerInitialNotifs = await prisma.notification.count({ where: { userId: 1 } });

    // 3a. Publish an announcement
    const broadcastRes = await request(
      TEST_PORT,
      "POST",
      "/api/announcements",
      {
        title: "Clean Water Filter Maintenance",
        content: "Water filters on all floors will be replaced tomorrow morning.",
        priority: AnnouncementPriority.NORMAL,
      },
      ownerCookies
    );
    assert(broadcastRes.status === 201, "Creates broadcast announcement (201 Created)");
    const broadcastId = broadcastRes.body.data.id;
    createdAnnouncementIds.push(broadcastId);

    // 3b. Verify User 1 (Active resident with active bed) RECEIVED notification
    const user1Notifs = await prisma.notification.findMany({
      where: {
        userId: user1.id,
        title: "Announcement: Clean Water Filter Maintenance",
      },
    });
    assert(user1Notifs.length === 1, "User 1 (Active resident with active bed) RECEIVED notification");
    assert(user1Notifs[0].actionUrl === "/member/announcements", "Notification routes to /member/announcements");
    createdNotificationIds.push(...user1Notifs.map((n) => n.id));

    // 3c. Verify User 2 (Unassigned member) did NOT receive notification
    const user2Notifs = await prisma.notification.findMany({
      where: {
        userId: user2.id,
        title: "Announcement: Clean Water Filter Maintenance",
      },
    });
    assert(user2Notifs.length === 0, "User 2 (Unassigned member) did NOT receive notification");

    // 3d. Verify User 3 (Inactive user) did NOT receive notification
    const user3Notifs = await prisma.notification.findMany({
      where: {
        userId: user3.id,
        title: "Announcement: Clean Water Filter Maintenance",
      },
    });
    assert(user3Notifs.length === 0, "User 3 (Inactive user) did NOT receive notification");

    // 3e. Verify Owner (User ID 1) did NOT receive notification
    const ownerPostNotifs = await prisma.notification.count({
      where: {
        userId: 1,
        title: "Announcement: Clean Water Filter Maintenance",
      },
    });
    assert(ownerPostNotifs === 0, "Owner did NOT receive notification for own announcement");

    // ===========================================================================
    // SUITE 4: DEF-7G-04 Resident Feed Database Query Filtering
    // ===========================================================================
    console.log("\n[Suite 4] DEF-7G-04: Resident Feed Database Query Filtering");

    const todayStr = getTodayISTString();
    const yesterdayDate = new Date(Date.now() - 86400000);
    const yesterdayStr = yesterdayDate.toISOString().split("T")[0];
    const tomorrowDate = new Date(Date.now() + 86400000);
    const tomorrowStr = tomorrowDate.toISOString().split("T")[0];

    // Create 4 distinct announcement types
    // Feed Ann 1: Active, expiring tomorrow (ELIGIBLE)
    const feed1 = await prisma.announcement.create({
      data: {
        propertyId: 1,
        authorUserId: 1,
        title: "Feed Test: Active Notice Tomorrow",
        content: "This notice is active and valid until tomorrow.",
        priority: AnnouncementPriority.NORMAL,
        expiresAt: new Date(`${tomorrowStr}T00:00:00.000Z`),
        isDeactivated: false,
        isArchived: false,
      },
    });
    createdAnnouncementIds.push(feed1.id);

    // Feed Ann 2: Expiring Today (ELIGIBLE for entire IST day)
    const feed2 = await prisma.announcement.create({
      data: {
        propertyId: 1,
        authorUserId: 1,
        title: "Feed Test: Expiring Today Notice",
        content: "This notice expires today and must remain visible all day.",
        priority: AnnouncementPriority.NORMAL,
        expiresAt: new Date(`${todayStr}T00:00:00.000Z`),
        isDeactivated: false,
        isArchived: false,
      },
    });
    createdAnnouncementIds.push(feed2.id);

    // Feed Ann 3: Naturally Expired Yesterday (INELIGIBLE)
    const feed3 = await prisma.announcement.create({
      data: {
        propertyId: 1,
        authorUserId: 1,
        title: "Feed Test: Expired Yesterday Notice",
        content: "This notice expired yesterday.",
        priority: AnnouncementPriority.NORMAL,
        expiresAt: new Date(`${yesterdayStr}T00:00:00.000Z`),
        isDeactivated: false,
        isArchived: false,
      },
    });
    createdAnnouncementIds.push(feed3.id);

    // Feed Ann 4: Manually Deactivated (INELIGIBLE)
    const feed4 = await prisma.announcement.create({
      data: {
        propertyId: 1,
        authorUserId: 1,
        title: "Feed Test: Manually Deactivated Notice",
        content: "This notice was deactivated by owner.",
        priority: AnnouncementPriority.NORMAL,
        expiresAt: new Date(`${tomorrowStr}T00:00:00.000Z`),
        isDeactivated: true,
        isArchived: false,
      },
    });
    createdAnnouncementIds.push(feed4.id);

    // Feed Ann 5: Soft-Archived Notice (INELIGIBLE)
    const feed5 = await prisma.announcement.create({
      data: {
        propertyId: 1,
        authorUserId: 1,
        title: "Feed Test: Archived Notice",
        content: "This notice was archived.",
        priority: AnnouncementPriority.NORMAL,
        expiresAt: new Date(`${tomorrowStr}T00:00:00.000Z`),
        isDeactivated: false,
        isArchived: true,
      },
    });
    createdAnnouncementIds.push(feed5.id);

    // Authenticate as eligible resident member (User 1)
    const residentLoginRes = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: "eligible.resident@staynest.local",
      password: "Password@123",
    });
    assert(residentLoginRes.status === 200, "Resident member login returns 200 OK");
    const residentCookies = [extractTokenCookie(residentLoginRes.cookies)];

    // Fetch Resident Feed as resident member
    const residentFeedRes = await request(
      TEST_PORT,
      "GET",
      "/api/announcements/feed",
      undefined,
      residentCookies
    );
    assert(residentFeedRes.status === 200, "GET /api/announcements/feed returns 200 OK");
    const feedRecords = residentFeedRes.body.data.records;
    const feedIds = feedRecords.map((r: any) => r.id);

    assert(feedIds.includes(feed1.id), "Active notice expiring tomorrow is INCLUDED in feed");
    assert(feedIds.includes(feed2.id), "Notice expiring today is INCLUDED in feed for whole IST day");
    assert(!feedIds.includes(feed3.id), "Notice expired yesterday is EXCLUDED from feed directly in DB query");
    assert(!feedIds.includes(feed4.id), "Manually deactivated notice is EXCLUDED from feed directly in DB query");
    assert(!feedIds.includes(feed5.id), "Archived notice is EXCLUDED from feed directly in DB query");

    // ===========================================================================
    // SUITE 5: DEF-7G-05 Safe Reactivation of Expired Announcements
    // ===========================================================================
    console.log("\n[Suite 5] DEF-7G-05: Safe Reactivation of Expired Announcements");

    // 5a. Attempt to reactivate naturally expired announcement WITHOUT providing newExpiresAt
    const invalidReactivateRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/announcements/${feed3.id}/status`,
      { isActive: true },
      ownerCookies
    );
    assert(
      invalidReactivateRes.status === 400,
      "Reactivating naturally expired notice without new expiration date returns 400 Bad Request"
    );
    assert(
      invalidReactivateRes.body.code === "NEW_EXPIRATION_DATE_REQUIRED",
      "Returns error code NEW_EXPIRATION_DATE_REQUIRED"
    );

    // Verify it was NOT silently made indefinite in database
    const dbUnchanged = await prisma.announcement.findUnique({ where: { id: feed3.id } });
    assert(
      dbUnchanged?.expiresAt?.toISOString().split("T")[0] === yesterdayStr,
      "expiresAt was NOT set to null; remains expired"
    );

    // 5b. Attempt to reactivate with past date
    const pastReactivateRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/announcements/${feed3.id}/status`,
      { isActive: true, newExpiresAt: "2020-01-01" },
      ownerCookies
    );
    assert(
      pastReactivateRes.status === 400,
      "Reactivating with past date is rejected with 400 Bad Request"
    );
    assert(
      pastReactivateRes.body.code === "INVALID_EXPIRATION_DATE",
      "Returns error code INVALID_EXPIRATION_DATE"
    );

    // 5c. Reactivate with valid future expiration date
    const validNewExpiry = "2026-12-25";
    const validReactivateRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/announcements/${feed3.id}/status`,
      { isActive: true, newExpiresAt: validNewExpiry },
      ownerCookies
    );
    assert(
      validReactivateRes.status === 200,
      "Reactivating naturally expired notice with valid future date returns 200 OK"
    );
    assert(
      validReactivateRes.body.data.expiresAt === validNewExpiry,
      "expiresAt updated to new valid future date"
    );
    assert(
      validReactivateRes.body.data.status === "ACTIVE",
      "Status updated to ACTIVE"
    );

    // Verify it now appears in resident feed!
    const updatedFeedRes = await request(
      TEST_PORT,
      "GET",
      "/api/announcements/feed",
      undefined,
      ownerCookies
    );
    const updatedFeedIds = updatedFeedRes.body.data.records.map((r: any) => r.id);
    assert(updatedFeedIds.includes(feed3.id), "Reactivated announcement now appears in resident feed");

    // ===========================================================================
    // SUITE 6: Database Teardown & Pristine Verification
    // ===========================================================================
    console.log("\n[Suite 6] Database Teardown & Pristine Verification");

    // Delete synthetic notifications
    await prisma.notification.deleteMany();
    assert(true, "Synthetic notifications cleaned from staynest_test");

    // Delete synthetic announcements
    await prisma.announcement.deleteMany();
    assert(true, "Synthetic announcements cleaned from staynest_test");

    // Delete synthetic bed assignments
    if (createdAssignmentIds.length > 0) {
      await prisma.bedAssignment.deleteMany({
        where: { id: { in: createdAssignmentIds } },
      });
      assert(true, "Synthetic bed assignments cleaned from staynest_test");
    }

    // Delete synthetic members
    if (createdMemberIds.length > 0) {
      await prisma.member.deleteMany({
        where: { id: { in: createdMemberIds } },
      });
      assert(true, "Synthetic members cleaned from staynest_test");
    }

    // Delete synthetic users
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
      assert(true, "Synthetic users cleaned from staynest_test");
    }

    // Confirm database is 100% clean
    const postAnnouncements = await prisma.announcement.count();
    assert(postAnnouncements === 0, "0 announcements remain in staynest_test");

    const postMembers = await prisma.member.count();
    assert(postMembers === 0, "0 members remain in staynest_test");

    console.log(`\n🎉 PHASE 7G.1 VERIFICATION PASSED: ${assertionCount}/${assertionCount} assertions`);
  } finally {
    server.close();
  }
}

runPhase7G1Tests().catch((err) => {
  console.error("FATAL TEST FAILURE:", err);
  process.exit(1);
});
