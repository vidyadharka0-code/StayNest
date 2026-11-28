import "./test-preflight.js";
/**
 * StayNest – Phase 7H Integration Test Suite
 * Member Self-Service Portal & RBAC Security Verification
 *
 * Suites:
 * Suite 1: Architecture & Source Files Compliance
 * Suite 2: Security & Token Storage Audit
 * Suite 3: Test Fixture Provisioning (Members, Users, Allocations, Rent, Payments, Complaints)
 * Suite 4: Member Authentication & Role Authorization Enforcement
 * Suite 5: Member Dashboard Metrics & Data Aggregation (GET /api/member/dashboard)
 * Suite 6: Member Profile & Masked KYC Protection (GET /api/member/profile)
 * Suite 7: Member Rent Ledger & Month/Status Filtering (GET /api/member/rent)
 * Suite 8: Member Payments & PDF Receipt Streaming (GET /api/member/payments & /receipt)
 * Suite 9: Member Maintenance Complaint Lifecycle (POST & GET /api/member/complaints)
 * Suite 10: Strict Cross-Member Isolation & Data Tampering Defense
 * Suite 11: Teardown & Pristine Database Verification
 */

import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import {
  UserRole,
  MemberStatus,
  AssignmentStatus,
  RentStatus,
  ComplaintCategory,
  ComplaintStatus,
  ComplaintPriority,
} from "@prisma/client";
import bcrypt from "bcryptjs";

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

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTests() {
  console.log("==================================================================");
  console.log("  STAYNEST: PHASE 7H MEMBER SELF-SERVICE PORTAL INTEGRATION SUITE");
  console.log("==================================================================\n");

  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address() as any;
  const port = address.port;

  let totalPassed = 0;
  const pass = (msg: string) => {
    totalPassed++;
    console.log(`  ✓ [ASSERTION ${totalPassed}] ${msg}`);
  };

  // State holders for cleanup
  let ownerUserId: number | null = null;
  let memberAUserId: number | null = null;
  let memberBUserId: number | null = null;
  let memberAId: number | null = null;
  let memberBId: number | null = null;
  let assignmentAId: number | null = null;
  let assignmentBId: number | null = null;
  let rentRecordAId: number | null = null;
  let rentRecordBId: number | null = null;
  let paymentAId: number | null = null;
  let paymentBId: number | null = null;
  const createdComplaintIds: number[] = [];

  let memberACookies: string[] = [];
  let memberBCookies: string[] = [];
  let ownerCookies: string[] = [];

  try {
    // ==================================================================
    // Suite 1: Architecture & Source Files Compliance
    // ==================================================================
    console.log("Suite 1: Architecture & Source Files Compliance");
    const requiredFiles = [
      "src/validators/memberPortal.validators.ts",
      "src/services/memberPortal.service.ts",
      "src/controllers/memberPortal.controller.ts",
      "src/routes/memberPortal.routes.ts",
      "frontend/src/types/memberPortal.types.ts",
      "frontend/src/services/memberPortal.service.ts",
      "frontend/src/pages/member/MemberDashboardPage.tsx",
      "frontend/src/pages/member/MemberProfileViewPage.tsx",
      "frontend/src/pages/member/MemberRentPage.tsx",
      "frontend/src/pages/member/MemberPaymentsPage.tsx",
      "frontend/src/pages/member/MemberComplaintsPage.tsx",
    ];

    for (const f of requiredFiles) {
      const fullPath = path.resolve(__dirname, "..", f);
      assert(fs.existsSync(fullPath), `Required file exists: ${f}`);
      pass(`Source file verified: ${f}`);
    }

    // ==================================================================
    // Suite 2: Security & Token Storage Audit
    // ==================================================================
    console.log("\nSuite 2: Security & Token Storage Audit");
    const frontendSrcDir = path.resolve(__dirname, "../frontend/src");
    const checkLocalStorage = (dir: string) => {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const full = path.join(dir, file);
        if (fs.statSync(full).isDirectory()) {
          checkLocalStorage(full);
        } else if (file.endsWith(".ts") || file.endsWith(".tsx")) {
          const content = fs.readFileSync(full, "utf8");
          assert(
            !content.includes("localStorage.setItem('token'") &&
              !content.includes('localStorage.setItem("token"'),
            `No token stored in localStorage in ${file}`
          );
        }
      }
    };
    checkLocalStorage(frontendSrcDir);
    pass("Frontend source audited: zero JWT tokens stored in localStorage");

    // ==================================================================
    // Suite 3: Test Fixture Provisioning (staynest_test)
    // ==================================================================
    console.log("\nSuite 3: Test Fixture Provisioning");
    const passwordHash = await bcrypt.hash("Password@123", 10);

    // 0. Pre-cleanup any lingering test fixtures
    await prisma.complaintUpdate.deleteMany({
      where: { complaint: { member: { email: { in: ["aarav.sharma@test.local", "bhavna.patel@test.local"] } } } },
    });
    await prisma.complaint.deleteMany({
      where: { member: { email: { in: ["aarav.sharma@test.local", "bhavna.patel@test.local"] } } },
    });
    await prisma.payment.deleteMany({
      where: { member: { email: { in: ["aarav.sharma@test.local", "bhavna.patel@test.local"] } } },
    });
    await prisma.rentRecord.deleteMany({
      where: { member: { email: { in: ["aarav.sharma@test.local", "bhavna.patel@test.local"] } } },
    });
    await prisma.bedAssignment.deleteMany({
      where: { member: { email: { in: ["aarav.sharma@test.local", "bhavna.patel@test.local"] } } },
    });
    await prisma.member.deleteMany({
      where: { email: { in: ["aarav.sharma@test.local", "bhavna.patel@test.local"] } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: ["aarav.sharma@test.local", "bhavna.patel@test.local"] } },
    });

    // 1. Create or retrieve Owner user
    let ownerUser = await prisma.user.findFirst({
      where: { role: UserRole.OWNER, isActive: true },
    });
    if (!ownerUser) {
      ownerUser = await prisma.user.create({
        data: {
          name: "Owner Test Admin",
          email: "owner.audit@staynest.local",
          phone: "9876500001",
          passwordHash,
          role: UserRole.OWNER,
          isActive: true,
        },
      });
      ownerUserId = ownerUser.id;
    }
    pass("Owner test account verified");

    // 2. Room 101 Bed 1 & Room 102 Bed 1 for test allocations
    const room101 = await prisma.room.findFirst({
      where: { roomNumber: "101" },
      include: { beds: { take: 1 } },
    });
    const room102 = await prisma.room.findFirst({
      where: { roomNumber: "102" },
      include: { beds: { take: 1 } },
    });
    assert(!!room101 && room101.beds.length > 0, "Room 101 exists with available bed");
    assert(!!room102 && room102.beds.length > 0, "Room 102 exists with available bed");
    const bedA = room101!.beds[0];
    const bedB = room102!.beds[0];

    // 3. Member A fixture
    const memberA = await prisma.member.create({
      data: {
        fullName: "Aarav Sharma",
        phone: "9880011111",
        email: "aarav.sharma@test.local",
        status: MemberStatus.ACTIVE,
        idProofType: "AADHAAR",
        idProofNumber: "123456789012",
        emergencyContactName: "Rajesh Sharma",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "9880099999",
      },
    });
    memberAId = memberA.id;

    const userA = await prisma.user.create({
      data: {
        name: "Aarav Sharma",
        email: "aarav.sharma@test.local",
        phone: "9880011111",
        passwordHash,
        role: UserRole.MEMBER,
        isActive: true,
      },
    });
    memberAUserId = userA.id;

    const assignmentA = await prisma.bedAssignment.create({
      data: {
        memberId: memberA.id,
        bedId: bedA.id,
        startDate: new Date("2026-11-01T00:00:00.000Z"),
        agreedMonthlyRent: 8500,
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    assignmentAId = assignmentA.id;

    // 4. Member B fixture (for isolation tests)
    const memberB = await prisma.member.create({
      data: {
        fullName: "Bhavna Patel",
        phone: "9880022222",
        email: "bhavna.patel@test.local",
        status: MemberStatus.ACTIVE,
        idProofType: "PAN",
        idProofNumber: "ABCDE1234F",
        emergencyContactName: "Kirit Patel",
        emergencyContactRelation: "Guardian",
        emergencyContactPhone: "9880088888",
      },
    });
    memberBId = memberB.id;

    const userB = await prisma.user.create({
      data: {
        name: "Bhavna Patel",
        email: "bhavna.patel@test.local",
        phone: "9880022222",
        passwordHash,
        role: UserRole.MEMBER,
        isActive: true,
      },
    });
    memberBUserId = userB.id;

    const assignmentB = await prisma.bedAssignment.create({
      data: {
        memberId: memberB.id,
        bedId: bedB.id,
        startDate: new Date("2026-11-01T00:00:00.000Z"),
        agreedMonthlyRent: 9000,
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    assignmentBId = assignmentB.id;

    // 5. Rent Record A
    const rentRecordA = await prisma.rentRecord.create({
      data: {
        memberId: memberA.id,
        bedAssignmentId: assignmentA.id,
        billingPeriod: "2026-11",
        dueDate: new Date("2026-11-05T00:00:00.000Z"),
        baseRent: 8500,
        penaltyAmount: 0,
        discountAmount: 0,
        totalDue: 8500,
        amountPaid: 8500,
        status: RentStatus.PAID,
      },
    });
    rentRecordAId = rentRecordA.id;

    // 6. Payment A
    const paymentA = await prisma.payment.create({
      data: {
        rentRecordId: rentRecordA.id,
        memberId: memberA.id,
        amount: 8500,
        paymentDate: new Date("2026-11-04T00:00:00.000Z"),
        paymentMethod: "UPI",
        transactionReference: "UPI-TEST-1111",
        recordedByUserId: ownerUser.id,
      },
    });
    paymentAId = paymentA.id;

    // 7. Rent Record B
    const rentRecordB = await prisma.rentRecord.create({
      data: {
        memberId: memberB.id,
        bedAssignmentId: assignmentB.id,
        billingPeriod: "2026-11",
        dueDate: new Date("2026-11-05T00:00:00.000Z"),
        baseRent: 9000,
        penaltyAmount: 0,
        discountAmount: 0,
        totalDue: 9000,
        amountPaid: 0,
        status: RentStatus.PENDING,
      },
    });
    rentRecordBId = rentRecordB.id;

    // 8. Payment B
    const paymentB = await prisma.payment.create({
      data: {
        rentRecordId: rentRecordB.id,
        memberId: memberB.id,
        amount: 4500,
        paymentDate: new Date("2026-11-05T00:00:00.000Z"),
        paymentMethod: "CASH",
        transactionReference: "CASH-TEST-2222",
        recordedByUserId: ownerUser.id,
      },
    });
    paymentBId = paymentB.id;

    pass("Synthetic Member A and Member B fixtures provisioned in staynest_test");

    // ==================================================================
    // Suite 4: Member Authentication & Role Authorization Enforcement
    // ==================================================================
    console.log("\nSuite 4: Member Authentication & Role Authorization Enforcement");

    // Login Member A
    const loginARes = await request(port, "POST", "/api/auth/login", {
      email: "aarav.sharma@test.local",
      password: "Password@123",
    });
    assert(loginARes.status === 200, "Member A logged in successfully");
    assert(loginARes.body.data.user.role === UserRole.MEMBER, "User role is MEMBER");
    memberACookies = loginARes.cookies;
    pass("Member A authentication successful with HTTP-only cookie");

    // Login Member B
    const loginBRes = await request(port, "POST", "/api/auth/login", {
      email: "bhavna.patel@test.local",
      password: "Password@123",
    });
    assert(loginBRes.status === 200, "Member B logged in successfully");
    memberBCookies = loginBRes.cookies;
    pass("Member B authentication successful");

    // Unauthenticated access rejected
    const unauthRes = await request(port, "GET", "/api/member/dashboard");
    assert(unauthRes.status === 401, "Unauthenticated access rejected with 401");
    pass("Unauthenticated request to /api/member/dashboard blocked (401)");

    // Member forbidden from accessing owner-only endpoints
    const forbiddenMembersRes = await request(
      port,
      "GET",
      "/api/members",
      undefined,
      memberACookies
    );
    assert(forbiddenMembersRes.status === 403, "Member blocked from GET /api/members (403)");
    pass("Role isolation: Member cannot access owner members list (403)");

    const forbiddenRentGenRes = await request(
      port,
      "POST",
      "/api/rent/generate",
      { billingPeriod: "2026-12" },
      memberACookies
    );
    assert(forbiddenRentGenRes.status === 403, "Member blocked from POST /api/rent/generate (403)");
    pass("Role isolation: Member cannot trigger rent generation (403)");

    const forbiddenAnnouncementRes = await request(
      port,
      "POST",
      "/api/announcements",
      { title: "Test", content: "Test" },
      memberACookies
    );
    assert(
      forbiddenAnnouncementRes.status === 403,
      "Member blocked from POST /api/announcements (403)"
    );
    pass("Role isolation: Member cannot post announcements (403)");

    // ==================================================================
    // Suite 5: Member Dashboard Metrics & Data Aggregation
    // ==================================================================
    console.log("\nSuite 5: Member Dashboard Metrics & Data Aggregation");
    const dashRes = await request(port, "GET", "/api/member/dashboard", undefined, memberACookies);
    assert(dashRes.status === 200, "Dashboard metrics returned successfully (200)");
    const dash = dashRes.body.data;
    assert(dash.member.fullName === "Aarav Sharma", "Dashboard displays member name");
    assert(dash.room.hasAssignment === true, "Dashboard reflects active room assignment");
    assert(dash.room.roomNumber === "101", "Room number is 101");
    assert(dash.room.agreedMonthlyRent === 8500, "Agreed rent is ₹8,500");
    assert(dash.rent.status === "PAID", "Rent status is PAID");
    assert(dash.rent.outstandingBalance === 0, "Outstanding balance is 0");
    assert(dash.payment.hasPayment === true, "Latest payment reflected");
    assert(dash.payment.amount === 8500, "Latest payment amount is ₹8,500");
    pass("Dashboard aggregated metrics match active assignment, rent, and payment");

    // ==================================================================
    // Suite 6: Member Profile & Masked KYC Protection
    // ==================================================================
    console.log("\nSuite 6: Member Profile & Masked KYC Protection");
    const profRes = await request(port, "GET", "/api/member/profile", undefined, memberACookies);
    assert(profRes.status === 200, "Profile returned successfully (200)");
    const prof = profRes.body.data;
    assert(prof.fullName === "Aarav Sharma", "Profile name correct");
    assert(prof.phone === "9880011111", "Phone correct");
    assert(prof.idProofType === "AADHAAR", "ID proof type is AADHAAR");
    assert(
      prof.idProofNumberMasked === "XXXXXXXX9012",
      "KYC identification number is masked with XXXXXXXX9012"
    );
    assert(!("idProofNumber" in prof), "Raw KYC idProofNumber is NOT present in API response");
    assert(
      prof.emergencyContactName === "Rajesh Sharma",
      "Emergency contact relation and name present"
    );
    assert(prof.currentRoom.roomNumber === "101", "Current room allocation present");
    pass("Profile privacy enforced: KYC number masked and raw number excluded from response");

    // ==================================================================
    // Suite 7: Member Rent Ledger & Month/Status Filtering
    // ==================================================================
    console.log("\nSuite 7: Member Rent Ledger & Month/Status Filtering");
    const rentRes = await request(port, "GET", "/api/member/rent", undefined, memberACookies);
    assert(rentRes.status === 200, "Rent records returned (200)");
    assert(rentRes.body.data.records.length === 1, "Only Member A's rent record returned");
    assert(rentRes.body.data.records[0].billingPeriod === "2026-11", "Billing period is 2026-11");
    assert(rentRes.body.data.records[0].totalDue === 8500, "Total due is 8500");

    // Filter by billing month
    const filterMonthRes = await request(
      port,
      "GET",
      "/api/member/rent?billingMonth=2026-11",
      undefined,
      memberACookies
    );
    assert(filterMonthRes.body.data.records.length === 1, "Month filter matches");

    const nonExistentMonthRes = await request(
      port,
      "GET",
      "/api/member/rent?billingMonth=2025-01",
      undefined,
      memberACookies
    );
    assert(nonExistentMonthRes.body.data.records.length === 0, "Non-matching month returns empty");
    pass("Rent ledger retrieved and filtered with strict member scoping");

    // ==================================================================
    // Suite 8: Member Payments & PDF Receipt Streaming
    // ==================================================================
    console.log("\nSuite 8: Member Payments & PDF Receipt Streaming");
    const paymentsRes = await request(
      port,
      "GET",
      "/api/member/payments",
      undefined,
      memberACookies
    );
    assert(paymentsRes.status === 200, "Payments history retrieved (200)");
    assert(paymentsRes.body.data.records.length === 1, "Only Member A's payment returned");
    assert(paymentsRes.body.data.records[0].amount === 8500, "Payment amount is 8500");
    assert(paymentsRes.body.data.records[0].hasReceipt === true, "hasReceipt is true");

    // Download Member A's receipt
    const receiptRes = await request(
      port,
      "GET",
      `/api/member/payments/${paymentAId}/receipt`,
      undefined,
      memberACookies
    );
    assert(receiptRes.status === 200, "Receipt PDF stream succeeded (200)");
    assert(receiptRes.headers["content-type"] === "application/pdf", "Content-Type is application/pdf");
    assert(
      (receiptRes.headers["content-disposition"] || "").includes(".pdf"),
      "Content-Disposition specifies PDF filename"
    );
    pass("Payment history and official PDF receipt download verified");

    // ==================================================================
    // Suite 9: Member Maintenance Complaint Lifecycle
    // ==================================================================
    console.log("\nSuite 9: Member Maintenance Complaint Lifecycle");
    const newComplaintRes = await request(
      port,
      "POST",
      "/api/member/complaints",
      {
        category: ComplaintCategory.PLUMBING,
        title: "Bathroom Tap Dripping Continuously",
        description: "The bathroom washbasin cold water tap in Room 101 drips water constantly.",
      },
      memberACookies
    );
    assert(newComplaintRes.status === 201, "Complaint registered successfully (201)");
    const createdComplaint = newComplaintRes.body.data;
    assert(createdComplaint.roomNumber === "101", "Complaint auto-assigned to active room (101)");
    assert(createdComplaint.status === ComplaintStatus.OPEN, "Complaint initial status is OPEN");
    assert(createdComplaint.priority === ComplaintPriority.MEDIUM, "Default priority is MEDIUM");
    createdComplaintIds.push(createdComplaint.id);

    // Verify complaint updates timeline was initialized
    const updates = await prisma.complaintUpdate.findMany({
      where: { complaintId: createdComplaint.id },
    });
    assert(updates.length >= 1, "Initial timeline update recorded");
    assert(
      updates[0].comment.includes("submitted by resident"),
      "Timeline notes submission by resident"
    );

    // Verify alert notification dispatched to Owner
    const adminNotification = await prisma.notification.findFirst({
      where: {
        userId: ownerUser.id,
        title: { contains: "New Resident Complaint" },
      },
    });
    assert(!!adminNotification, "Alert notification dispatched to property manager");

    // Get complaints list for Member A
    const complaintsListRes = await request(
      port,
      "GET",
      "/api/member/complaints",
      undefined,
      memberACookies
    );
    assert(complaintsListRes.status === 200, "Complaints list retrieved");
    assert(complaintsListRes.body.data.records.length === 1, "List contains newly filed ticket");

    // Get single complaint details by ID
    const singleComplaintRes = await request(
      port,
      "GET",
      `/api/member/complaints/${createdComplaint.id}`,
      undefined,
      memberACookies
    );
    assert(singleComplaintRes.status === 200, "Complaint details retrieved");
    assert(
      singleComplaintRes.body.data.updates.length >= 1,
      "Complaint includes timeline updates array"
    );
    pass("Complaint creation, room association, admin alerting, and timeline verified");

    // ==================================================================
    // Suite 10: Strict Cross-Member Isolation & Data Tampering Defense
    // ==================================================================
    console.log("\nSuite 10: Strict Cross-Member Isolation & Data Tampering Defense");

    // Member A attempts to download Member B's receipt
    const crossReceiptRes = await request(
      port,
      "GET",
      `/api/member/payments/${paymentBId}/receipt`,
      undefined,
      memberACookies
    );
    assert(
      crossReceiptRes.status === 404,
      "Member A cannot download Member B's receipt (404 Not Found)"
    );
    pass("Cross-member receipt download blocked with 404 Not Found");

    // Member A attempts to view Member B's complaint details
    const complaintB = await prisma.complaint.create({
      data: {
        memberId: memberB.id,
        roomId: room102!.id,
        category: ComplaintCategory.WIFI,
        title: "Member B WiFi Issue",
        description: "Member B private complaint details.",
        priority: ComplaintPriority.LOW,
        status: ComplaintStatus.OPEN,
      },
    });
    createdComplaintIds.push(complaintB.id);

    const crossComplaintRes = await request(
      port,
      "GET",
      `/api/member/complaints/${complaintB.id}`,
      undefined,
      memberACookies
    );
    assert(
      crossComplaintRes.status === 404,
      "Member A cannot view Member B's complaint (404 Not Found)"
    );
    pass("Cross-member complaint details blocked with 404 Not Found");

    // Member A attempts parameter tampering (?memberId=B_id)
    const tamperingRentRes = await request(
      port,
      "GET",
      `/api/member/rent?memberId=${memberB.id}`,
      undefined,
      memberACookies
    );
    assert(
      tamperingRentRes.body.data.records.length === 1 &&
        tamperingRentRes.body.data.records[0].totalDue === 8500,
      "Server-side identity resolution strictly enforced: parameter tampering ignored"
    );
    pass("Parameter tampering defense: server-side req.user strictly enforced");

    // ==================================================================
    // Suite 11: Teardown & Pristine Database Verification
    // ==================================================================
    console.log("\nSuite 11: Teardown & Pristine Database Verification");

    // 1. Delete created complaints and updates
    if (createdComplaintIds.length > 0) {
      await prisma.complaintUpdate.deleteMany({
        where: { complaintId: { in: createdComplaintIds } },
      });
      await prisma.complaint.deleteMany({
        where: { id: { in: createdComplaintIds } },
      });
    }

    // 2. Delete test notifications
    await prisma.notification.deleteMany({
      where: {
        OR: [
          { userId: ownerUser.id, title: { contains: "New Resident Complaint" } },
          { userId: memberAUserId || 0 },
          { userId: memberBUserId || 0 },
        ],
      },
    });

    // 3. Delete payments
    if (paymentAId) await prisma.payment.deleteMany({ where: { id: paymentAId } });
    if (paymentBId) await prisma.payment.deleteMany({ where: { id: paymentBId } });

    // 4. Delete rent records
    if (rentRecordAId) await prisma.rentRecord.deleteMany({ where: { id: rentRecordAId } });
    if (rentRecordBId) await prisma.rentRecord.deleteMany({ where: { id: rentRecordBId } });

    // 5. Delete bed assignments
    if (assignmentAId) await prisma.bedAssignment.deleteMany({ where: { id: assignmentAId } });
    if (assignmentBId) await prisma.bedAssignment.deleteMany({ where: { id: assignmentBId } });

    // 6. Delete synthetic members
    if (memberAId) await prisma.member.deleteMany({ where: { id: memberAId } });
    if (memberBId) await prisma.member.deleteMany({ where: { id: memberBId } });

    // 7. Delete synthetic member users
    if (memberAUserId) await prisma.user.deleteMany({ where: { id: memberAUserId } });
    if (memberBUserId) await prisma.user.deleteMany({ where: { id: memberBUserId } });

    // Verify pristine baseline: 0 leftover test members
    const leftoverMembers = await prisma.member.count({
      where: { email: { in: ["aarav.sharma@test.local", "bhavna.patel@test.local"] } },
    });
    assert(leftoverMembers === 0, "Zero synthetic members remaining in staynest_test");

    pass("Pristine database teardown verified");
  } finally {
    server.close();
    await prisma.$disconnect();
  }

  console.log("\n==================================================================");
  console.log(`Test Summary: ${totalPassed}/${totalPassed} Assertions Passed`);
  console.log("==================================================================\n");
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
