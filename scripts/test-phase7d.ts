import "./test-preflight.js";
import http from "http";
import fs from "fs";
import path from "path";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { BedStatus, AssignmentStatus, MemberStatus, RentStatus, PaymentMethod } from "@prisma/client";

// Set test environment flags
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
        res.on("data", (chunk) => {
          chunks.push(chunk);
        });
        res.on("end", () => {
          const rawBuffer = Buffer.concat(chunks);
          let parsedBody;
          try {
            parsedBody = JSON.parse(rawBuffer.toString("utf8"));
          } catch {
            parsedBody = rawBuffer.toString("utf8");
          }

          const rawCookies = res.headers["set-cookie"] || [];
          const cookieArray = Array.isArray(rawCookies) ? rawCookies : [rawCookies];

          resolve({
            status: res.statusCode || 500,
            headers: res.headers,
            body: parsedBody,
            cookies: cookieArray,
          });
        });
      }
    );

    req.on("error", (err) => {
      reject(err);
    });

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

let passedAssertions = 0;
let totalAssertions = 0;

function assert(condition: boolean, message: string) {
  totalAssertions++;
  if (condition) {
    passedAssertions++;
    console.log(`  \x1b[32m✓\x1b[0m ${message}`);
  } else {
    console.error(`  \x1b[31m✗\x1b[0m ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runPhase7dTests() {
  console.log("\n==================================================================");
  console.log("  StayNest – Phase 7D: Rent Management UI & Integration Tests");
  console.log("==================================================================\n");

  const app = createApp();
  let server: http.Server;
  const port = 5126;

  await new Promise<void>((resolve) => {
    server = app.listen(port, () => {
      console.log(`Test server running on port ${port}\n`);
      resolve();
    });
  });

  let authCookies: string[] = [];
  let testMemberId: number | null = null;
  let testAssignmentId: number | null = null;
  let testRentId: number | null = null;
  let testPaymentId: number | null = null;
  const targetBedId = 1; // 101-A

  try {
    // -------------------------------------------------------------------------
    // TEST SUITE 1: Frontend Files & Component Hierarchy Verification
    // -------------------------------------------------------------------------
    console.log("[Suite 1] Frontend Rent Components & File Verification");

    const frontendDir = path.resolve(process.cwd(), "frontend");
    const componentsDir = path.join(frontendDir, "src", "components", "rent");
    const pagesDir = path.join(frontendDir, "src", "pages");
    const servicesDir = path.join(frontendDir, "src", "services");
    const typesDir = path.join(frontendDir, "src", "types");
    const utilsDir = path.join(frontendDir, "src", "utils");

    assert(fs.existsSync(path.join(componentsDir, "RentStatusBadge.tsx")), "RentStatusBadge.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "RentSummaryCards.tsx")), "RentSummaryCards.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "RentCollectionChart.tsx")), "RentCollectionChart.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "RentFilters.tsx")), "RentFilters.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "RentRecordsTable.tsx")), "RentRecordsTable.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "RecordPaymentDialog.tsx")), "RecordPaymentDialog.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "GenerateRentDialog.tsx")), "GenerateRentDialog.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "RentPaymentHistory.tsx")), "RentPaymentHistory.tsx exists");

    assert(fs.existsSync(path.join(pagesDir, "RentDashboardPage.tsx")), "RentDashboardPage.tsx exists");
    assert(fs.existsSync(path.join(pagesDir, "RentRecordsPage.tsx")), "RentRecordsPage.tsx exists");
    assert(fs.existsSync(path.join(pagesDir, "RentDetailsPage.tsx")), "RentDetailsPage.tsx exists");
    assert(fs.existsSync(path.join(pagesDir, "GenerateRentPage.tsx")), "GenerateRentPage.tsx exists");

    assert(fs.existsSync(path.join(servicesDir, "rent.service.ts")), "rent.service.ts exists");
    assert(fs.existsSync(path.join(servicesDir, "payment.service.ts")), "payment.service.ts exists");
    assert(fs.existsSync(path.join(typesDir, "rent.types.ts")), "rent.types.ts exists");
    assert(fs.existsSync(path.join(typesDir, "payment.types.ts")), "payment.types.ts exists");
    assert(fs.existsSync(path.join(utilsDir, "formatters.ts")), "formatters.ts exists");

    const distIndex = path.join(frontendDir, "dist", "index.html");
    assert(fs.existsSync(distIndex), "Production build output dist/index.html verified");

    // -------------------------------------------------------------------------
    // TEST SUITE 2: Security Audit (Zero LocalStorage Tokens across all code)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 2] Frontend Security & Cookie Compliance");

    const srcDir = path.join(frontendDir, "src");
    const checkNoTokensInDir = (dir: string) => {
      const entries = fs.readdirSync(dir);
      for (const entry of entries) {
        const fullPath = path.join(dir, entry);
        if (fs.statSync(fullPath).isDirectory()) {
          checkNoTokensInDir(fullPath);
        } else if (entry.endsWith(".ts") || entry.endsWith(".tsx")) {
          const content = fs.readFileSync(fullPath, "utf-8");
          const hasTokenStorage =
            content.includes("localStorage.setItem('token'") ||
            content.includes('localStorage.setItem("token"') ||
            content.includes("localStorage.setItem('staynest_token'") ||
            content.includes("sessionStorage.setItem('token'");
          assert(!hasTokenStorage, `No token storage detected in ${entry}`);
        }
      }
    };
    checkNoTokensInDir(srcDir);

    // -------------------------------------------------------------------------
    // TEST SUITE 3: Owner Authentication & Protected Routes
    // -------------------------------------------------------------------------
    console.log("\n[Suite 3] Owner Authentication & Protected Route Enforcement");

    // Unauthenticated rejection
    const unauthRentRes = await request(port, "GET", "/api/rent");
    assert(unauthRentRes.status === 401, "GET /api/rent rejects unauthenticated request with 401");

    const unauthSummaryRes = await request(port, "GET", "/api/rent/summary");
    assert(unauthSummaryRes.status === 401, "GET /api/rent/summary rejects unauthenticated request with 401");

    const unauthGenRes = await request(port, "POST", "/api/rent/generate", { billingMonth: 11, billingYear: 2026 });
    assert(unauthGenRes.status === 401, "POST /api/rent/generate rejects unauthenticated request with 401");

    // Owner Login
    const loginRes = await request(
      port,
      "POST",
      "/api/auth/login",
      { email: "vidyadharka0@gmail.com", password: "Admin@StayNest2026" },
      undefined,
      { Origin: "http://localhost:3000" }
    );
    assert(loginRes.status === 200, "Owner login successful with HTTP 200");
    authCookies = loginRes.cookies;
    assert(authCookies.length > 0, "HTTP-only session cookie established");

    // -------------------------------------------------------------------------
    // TEST SUITE 4: Rent Summary API Integration & Metric Computations
    // -------------------------------------------------------------------------
    console.log("\n[Suite 4] Rent Summary API Integration & Calculations");

    const summaryRes = await request(port, "GET", "/api/rent/summary?billingYear=2026&billingMonth=11", undefined, authCookies);
    assert(summaryRes.status === 200, "GET /api/rent/summary returns HTTP 200");
    assert(summaryRes.body.success === true, "Rent summary success is true");
    assert(typeof summaryRes.body.data.totalRentGenerated === "number", "totalRentGenerated is numeric");
    assert(typeof summaryRes.body.data.paidAmount === "number", "paidAmount is numeric");
    assert(typeof summaryRes.body.data.pendingRentAmount === "number", "pendingRentAmount is numeric");
    assert(typeof summaryRes.body.data.overdueRentAmount === "number", "overdueRentAmount is numeric");
    assert(typeof summaryRes.body.data.billedMembersCount === "number", "billedMembersCount is numeric");

    // -------------------------------------------------------------------------
    // TEST SUITE 5: Rent Generation Lifecycle & Idempotency Safeguards
    // -------------------------------------------------------------------------
    console.log("\n[Suite 5] Rent Generation Lifecycle & Idempotency");

    // Pre-flight cleanup for safety
    await prisma.payment.deleteMany({ where: { notes: { contains: "Phase7D-Test" } } });
    await prisma.rentRecord.deleteMany({ where: { billingPeriod: "2026-11", member: { email: "phase7d.tenant@staynest.local" } } });
    await prisma.bedAssignment.deleteMany({ where: { member: { email: "phase7d.tenant@staynest.local" } } });
    await prisma.member.deleteMany({ where: { email: "phase7d.tenant@staynest.local" } });

    // Create synthetic active member with assignment starting 2026-11-01
    const testMember = await prisma.member.create({
      data: {
        fullName: "Phase7D Test Tenant",
        phone: "+919988776655",
        email: "phase7d.tenant@staynest.local",
        status: MemberStatus.ACTIVE,
        idProofType: "Aadhaar",
        idProofNumber: "987654321098",
        emergencyContactName: "Emergency Contact",
        emergencyContactPhone: "+919988776600",
        emergencyContactRelation: "Family",
      },
    });
    testMemberId = testMember.id;
    assert(testMember.id > 0, "Synthetic test member created");

    const testAssignment = await prisma.bedAssignment.create({
      data: {
        memberId: testMember.id,
        bedId: targetBedId,
        startDate: new Date("2026-11-01T00:00:00.000Z"),
        agreedMonthlyRent: 7500.0,
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    testAssignmentId = testAssignment.id;
    await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.OCCUPIED } });
    assert(testAssignment.id > 0, "Synthetic bed assignment created on Bed 101-A (Rent: ₹7,500)");

    // Trigger rent generation for 2026-11
    const genRes1 = await request(
      port,
      "POST",
      "/api/rent/generate",
      { billingMonth: 11, billingYear: 2026, dueDay: 5 },
      authCookies
    );
    assert(genRes1.status === 200, "POST /api/rent/generate returns 200 OK");
    assert(genRes1.body.success === true, "Generation success = true");
    assert(genRes1.body.data.generatedCount >= 1, "Generated count >= 1 for eligible test member");

    // Verify idempotency: duplicate generation does not create duplicate bills
    const genRes2 = await request(
      port,
      "POST",
      "/api/rent/generate",
      { billingMonth: 11, billingYear: 2026, dueDay: 5 },
      authCookies
    );
    assert(genRes2.status === 200, "Duplicate POST /api/rent/generate returns 200 OK");
    assert(genRes2.body.data.skippedCount >= 1, "Skipped count >= 1 due to existing bill");
    const skippedMember = genRes2.body.data.skippedDetails.find((d: any) => d.memberId === testMember.id);
    assert(skippedMember?.reason === "RENT_ALREADY_EXISTS", "Skipped reason is RENT_ALREADY_EXISTS");

    // -------------------------------------------------------------------------
    // TEST SUITE 6: Rent Records Listing, Filtering & Details Retrieval
    // -------------------------------------------------------------------------
    console.log("\n[Suite 6] Rent Records Listing, Filtering & Details");

    const listRes = await request(
      port,
      "GET",
      `/api/rent?billingYear=2026&billingMonth=11&search=Phase7D`,
      undefined,
      authCookies
    );
    assert(listRes.status === 200, "GET /api/rent with search & filters returns 200 OK");
    assert(listRes.body.data.records.length === 1, "Search returns exact matching test rent record");
    const foundRecord = listRes.body.data.records[0];
    testRentId = foundRecord.id;
    assert(foundRecord.totalDue === 7500, "Record totalDue is exactly 7500");
    assert(foundRecord.amountPaid === 0, "Record amountPaid is initially 0");
    assert(foundRecord.status === "PENDING" || foundRecord.status === "OVERDUE", "Record status is PENDING or OVERDUE");
    assert(foundRecord.member.phone === "+919988776655", "Record member phone matches");
    assert(foundRecord.bedAssignment.bed.bedCode === "101-A", "Record bed code is 101-A");

    // Single rent record details
    const detailRes = await request(port, "GET", `/api/rent/${testRentId}`, undefined, authCookies);
    assert(detailRes.status === 200, "GET /api/rent/:rentId returns 200 OK");
    assert(detailRes.body.data.rentRecord.id === testRentId, "Retrieved rent record ID matches");
    assert(detailRes.body.data.rentRecord.member.fullName === "Phase7D Test Tenant", "Member name verified in detail");

    // -------------------------------------------------------------------------
    // TEST SUITE 7: Payment Recording Integration & Validations
    // -------------------------------------------------------------------------
    console.log("\n[Suite 7] Payment Recording Integration & Safeguards");

    // Test rejection: payment <= 0
    const zeroPayRes = await request(
      port,
      "POST",
      "/api/payments",
      { rentRecordId: testRentId, amount: 0, paymentMethod: PaymentMethod.UPI },
      authCookies
    );
    assert(zeroPayRes.status === 400, "Payment amount 0 rejected with HTTP 400");

    // Test rejection: payment exceeding total balance
    const overPayRes = await request(
      port,
      "POST",
      "/api/payments",
      { rentRecordId: testRentId, amount: 15000, paymentMethod: PaymentMethod.UPI },
      authCookies
    );
    assert(
      overPayRes.status === 409,
      "Payment exceeding balance (₹15,000) rejected with HTTP 409 PAYMENT_EXCEEDS_BALANCE"
    );

    // Record valid partial payment of ₹3,000
    const validPayRes = await request(
      port,
      "POST",
      "/api/payments",
      {
        rentRecordId: testRentId,
        amount: 3000,
        paymentMethod: PaymentMethod.UPI,
        transactionReference: "UPI-PHASE7D-TEST-123456",
        notes: "Phase7D-Test Partial Payment",
      },
      authCookies
    );
    assert(validPayRes.status === 201, "Valid partial payment returns 201 Created");
    assert(validPayRes.body.data.amount === 3000, "Payment amount is 3000");
    assert(validPayRes.body.data.balance === 4500, "Outstanding balance is 4500");
    assert(validPayRes.body.data.rentStatus === "PARTIALLY_PAID", "Rent status transitions to PARTIALLY_PAID");
    testPaymentId = validPayRes.body.data.id;

    // Verify GET /api/rent/:rentId post-payment
    const postPayRecordRes = await request(port, "GET", `/api/rent/${testRentId}`, undefined, authCookies);
    assert(postPayRecordRes.body.data.rentRecord.amountPaid === 3000, "amountPaid updated to 3000 in DB");
    assert(postPayRecordRes.body.data.rentRecord.status === "PARTIALLY_PAID", "Rent record status updated to PARTIALLY_PAID in DB");

    // Verify payment history at GET /api/rent/:rentId/payments
    const payHistoryRes = await request(port, "GET", `/api/rent/${testRentId}/payments`, undefined, authCookies);
    assert(payHistoryRes.status === 200, "GET /api/rent/:rentId/payments returns 200 OK");
    assert(payHistoryRes.body.data.payments.length === 1, "Rent record has 1 payment in history");
    assert(payHistoryRes.body.data.payments[0].amount === 3000, "History payment amount matches 3000");

    // -------------------------------------------------------------------------
    // TEST SUITE 8: Payment Reversal Audit Trail & Balance Reversion
    // -------------------------------------------------------------------------
    console.log("\n[Suite 8] Payment Reversal Audit Trail & Balance Reversion");

    const reverseRes = await request(
      port,
      "POST",
      `/api/payments/${testPaymentId}/reverse`,
      { reason: "Phase 7D Test Reversal Verification", notes: "Test audit trail" },
      authCookies
    );
    assert(reverseRes.status === 200, "POST /api/payments/:id/reverse returns 200 OK");
    assert(reverseRes.body.data.payment.isReversed === true, "Payment entity isReversed = true");
    assert(reverseRes.body.data.payment.reversalReason === "Phase 7D Test Reversal Verification", "Reversal reason saved");

    // Verify rent record balance restored
    const postReverseRecordRes = await request(port, "GET", `/api/rent/${testRentId}`, undefined, authCookies);
    assert(postReverseRecordRes.body.data.rentRecord.amountPaid === 0, "amountPaid restored to 0 after reversal");
    const restoredBalance = postReverseRecordRes.body.data.rentRecord.totalDue - postReverseRecordRes.body.data.rentRecord.amountPaid;
    assert(restoredBalance === 7500, "Calculated balance restored to full ₹7,500");

    // -------------------------------------------------------------------------
    // TEST SUITE 9: Database Teardown & Pristine Verification
    // -------------------------------------------------------------------------
    console.log("\n[Suite 9] Database Teardown & Seed Isolation");

    if (testPaymentId) {
      await prisma.payment.deleteMany({ where: { id: testPaymentId } });
    }
    if (testRentId) {
      await prisma.rentRecord.deleteMany({ where: { id: testRentId } });
    }
    if (testAssignmentId) {
      await prisma.bedAssignment.deleteMany({ where: { id: testAssignmentId } });
    }
    if (testMemberId) {
      await prisma.member.deleteMany({ where: { id: testMemberId } });
    }
    await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.AVAILABLE } });

    const remainingMembers = await prisma.member.count();
    const remainingAssignments = await prisma.bedAssignment.count();
    const remainingRent = await prisma.rentRecord.count();
    const remainingPayments = await prisma.payment.count();

    assert(remainingMembers === 0, "Zero test members remain in MySQL");
    assert(remainingAssignments === 0, "Zero test assignments remain in MySQL");
    assert(remainingRent === 0, "Zero test rent records remain in MySQL");
    assert(remainingPayments === 0, "Zero test payments remain in MySQL");

    const availableBeds = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });
    assert(availableBeds === 128, "All 128 beds returned to AVAILABLE status");

  } finally {
    // Teardown cleanup guarantee
    try {
      if (testPaymentId) await prisma.payment.deleteMany({ where: { id: testPaymentId } });
      if (testRentId) await prisma.rentRecord.deleteMany({ where: { id: testRentId } });
      if (testAssignmentId) await prisma.bedAssignment.deleteMany({ where: { id: testAssignmentId } });
      if (testMemberId) await prisma.member.deleteMany({ where: { id: testMemberId } });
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
  console.log(`  PHASE 7D TEST SUMMARY: ${passedAssertions}/${totalAssertions} PASSED (${Math.round((passedAssertions / totalAssertions) * 100)}%)`);
  console.log("==================================================================\n");

  if (passedAssertions !== totalAssertions) {
    process.exit(1);
  }
}

runPhase7dTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
