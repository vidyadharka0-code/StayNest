import "./test-preflight.js";
/**
 * StayNest – Phase 7E Integration Test Suite
 *
 * Covers:
 * Suite 1: Frontend Files & Component Architecture
 * Suite 2: Security & Token Storage Compliance
 * Suite 3: Owner Authentication & Route Protection
 * Suite 4: Payments Listing, Filtering & Pagination (GET /api/payments)
 * Suite 5: Payment Summary API (GET /api/payments/summary)
 * Suite 6: Payment Details API (GET /api/payments/:id)
 * Suite 7: Payment PDF Receipt Endpoint (GET /api/payments/:id/receipt)
 * Suite 8: Payment Reversal Workflow & Financial Invariance (POST /api/payments/:id/reverse)
 * Suite 9: Database Teardown & Pristine Verification
 */

import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { BedStatus, MemberStatus, AssignmentStatus, PaymentMethod } from "@prisma/client";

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
          const responseCookies: string[] = [];
          const setCookieHeader = res.headers["set-cookie"];
          if (Array.isArray(setCookieHeader)) {
            responseCookies.push(...setCookieHeader);
          } else if (setCookieHeader) {
            responseCookies.push(setCookieHeader);
          }
          resolve({
            status: res.statusCode || 0,
            headers: res.headers,
            body: parsedBody,
            rawBuffer,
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

function getAllFiles(dirPath: string, extensions: string[]): string[] {
  let files: string[] = [];
  const items = fs.readdirSync(dirPath);
  for (const item of items) {
    const fullPath = path.join(dirPath, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      files = files.concat(getAllFiles(fullPath, extensions));
    } else if (extensions.some((ext) => item.endsWith(ext))) {
      files.push(fullPath);
    }
  }
  return files;
}

async function runPhase7eTests() {
  console.log("==================================================================");
  console.log("  StayNest: Phase 7E Payment Collection UI Integration Suite");
  console.log("==================================================================\n");

  const app = createApp();
  const TEST_PORT = 5127;
  let server: http.Server;

  await new Promise<void>((resolve) => {
    server = app.listen(TEST_PORT, () => {
      resolve();
    });
  });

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

  let ownerCookies: string[] = [];
  let testMemberId: number | null = null;
  let targetBedId: number = 1;
  let testAssignmentId: number | null = null;
  let testRentId: number | null = null;
  let testPaymentId: number | null = null;

  try {
    // -------------------------------------------------------------------------
    // TEST SUITE 1: Frontend Files & Component Architecture
    // -------------------------------------------------------------------------
    console.log("[Suite 1] Frontend Payment Components & File Verification");

    const requiredFiles = [
      "frontend/src/types/payment.types.ts",
      "frontend/src/services/payment.service.ts",
      "frontend/src/components/payments/PaymentStatusBadge.tsx",
      "frontend/src/components/payments/PaymentSummaryCards.tsx",
      "frontend/src/components/payments/PaymentMethodBreakdown.tsx",
      "frontend/src/components/payments/PaymentFilters.tsx",
      "frontend/src/components/payments/PaymentsTable.tsx",
      "frontend/src/components/payments/PaymentDetailsDialog.tsx",
      "frontend/src/components/payments/ReversePaymentDialog.tsx",
      "frontend/src/components/payments/PaymentExportButton.tsx",
      "frontend/src/pages/PaymentsPage.tsx",
      "frontend/src/pages/PaymentDetailsPage.tsx",
    ];

    for (const relPath of requiredFiles) {
      const fullPath = path.join(__dirname, "..", relPath);
      assert(fs.existsSync(fullPath), `File exists: ${relPath}`);
    }

    // -------------------------------------------------------------------------
    // TEST SUITE 2: Security & Token Storage Compliance
    // -------------------------------------------------------------------------
    console.log("\n[Suite 2] Frontend Security & Cookie Compliance (No Token in Storage)");

    const frontendSrc = path.join(__dirname, "../frontend/src");
    const sourceFiles = getAllFiles(frontendSrc, [".ts", ".tsx"]);

    for (const filePath of sourceFiles) {
      const content = fs.readFileSync(filePath, "utf-8");
      const relPath = path.relative(frontendSrc, filePath);
      const hasLocalToken =
        content.includes("localStorage.setItem('token'") ||
        content.includes('localStorage.setItem("token"') ||
        content.includes("localStorage.setItem('staynest_token'") ||
        content.includes('localStorage.setItem("staynest_token"');
      const hasSessionToken =
        content.includes("sessionStorage.setItem('token'") ||
        content.includes('sessionStorage.setItem("token"');
      assert(!hasLocalToken && !hasSessionToken, `No sensitive token storage in ${relPath}`);
    }

    // -------------------------------------------------------------------------
    // TEST SUITE 3: Owner Authentication & Protected Route Guard
    // -------------------------------------------------------------------------
    console.log("\n[Suite 3] Owner Authentication & Protected Route Guard");

    const unauthGetRes = await request(TEST_PORT, "GET", "/api/payments");
    assert(unauthGetRes.status === 401, "GET /api/payments rejects unauthenticated with 401");

    const unauthSummaryRes = await request(TEST_PORT, "GET", "/api/payments/summary");
    assert(unauthSummaryRes.status === 401, "GET /api/payments/summary rejects unauthenticated with 401");

    const unauthReverseRes = await request(TEST_PORT, "POST", "/api/payments/1/reverse", { reason: "Testing unauth" });
    assert(unauthReverseRes.status === 401, "POST /api/payments/:id/reverse rejects unauthenticated with 401");

    const unauthReceiptRes = await request(TEST_PORT, "GET", "/api/payments/1/receipt");
    assert(unauthReceiptRes.status === 401, "GET /api/payments/:id/receipt rejects unauthenticated with 401");

    // Authenticate owner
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
    assert(loginRes.status === 200, "Owner login succeeds with status 200");
    ownerCookies = loginRes.cookies;
    assert(ownerCookies.length > 0, "Owner session cookie received");

    // -------------------------------------------------------------------------
    // SETUP: Create synthetic Member, BedAssignment, RentRecord & Payment
    // -------------------------------------------------------------------------
    console.log("\n[Setup] Provisioning synthetic test tenant, bill and payment");

    const testBed = await prisma.bed.findFirst({
      where: { bedNumber: "A", room: { roomNumber: "101" } },
      include: { room: true },
    });
    assert(Boolean(testBed), "Target bed 101-A located");
    targetBedId = testBed!.id;

    await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.AVAILABLE } });

    const newMember = await prisma.member.create({
      data: {
        fullName: "Anand R. Verma",
        phone: "9845099999",
        email: "anand.verma@test.com",
        idProofType: "Aadhaar",
        idProofNumber: "998877665544",
        emergencyContactName: "Ramesh Verma",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "9845088888",
        status: MemberStatus.ACTIVE,
      },
    });
    testMemberId = newMember.id;
    assert(Boolean(testMemberId), `Synthetic member created (ID: #${testMemberId})`);

    const newAssignment = await prisma.bedAssignment.create({
      data: {
        memberId: testMemberId,
        bedId: targetBedId,
        startDate: new Date("2026-11-01"),
        agreedMonthlyRent: 7500.0,
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    testAssignmentId = newAssignment.id;
    await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.OCCUPIED } });
    assert(Boolean(testAssignmentId), `Active bed assignment created (ID: #${testAssignmentId})`);

    const newRent = await prisma.rentRecord.create({
      data: {
        memberId: testMemberId,
        bedAssignmentId: testAssignmentId,
        billingPeriod: "2026-11",
        dueDate: new Date("2026-11-05"),
        baseRent: 7500.0,
        totalDue: 7500.0,
        amountPaid: 0.0,
        status: "PENDING",
      },
    });
    testRentId = newRent.id;
    assert(Boolean(testRentId), `Rent bill created (ID: #${testRentId})`);

    // Record initial UPI payment of ₹3,000
    const recordPayRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: testRentId,
        amount: 3000.0,
        paymentMethod: "UPI",
        transactionReference: "UPI-TEST-TXN-12345",
        paymentDate: "2026-11-03",
        notes: "Advance UPI partial payment for Nov rent",
      },
      ownerCookies,
      { "Idempotency-Key": `idemp-pay-7e-test-${Date.now()}` }
    );
    assert(recordPayRes.status === 201, "POST /api/payments succeeds with 201 Created");
    testPaymentId = recordPayRes.body.data.id;
    assert(Boolean(testPaymentId), `Payment recorded successfully (ID: #${testPaymentId})`);

    // -------------------------------------------------------------------------
    // TEST SUITE 4: Payments Listing & Filters (GET /api/payments)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 4] Payments Listing, Filtering & Pagination");

    const listRes = await request(TEST_PORT, "GET", "/api/payments?page=1&limit=10", undefined, ownerCookies);
    assert(listRes.status === 200, "GET /api/payments returns 200 OK");
    assert(Array.isArray(listRes.body.data.records), "Returns records array");
    assert(Boolean(listRes.body.data.pagination), "Returns pagination object");

    const foundPayment = listRes.body.data.records.find((p: any) => p.id === testPaymentId);
    assert(Boolean(foundPayment), "Recorded payment present in list results");
    assert(foundPayment.amount === 3000, "Payment amount matches ₹3,000");
    assert(foundPayment.paymentMethod === "UPI", "Payment method matches UPI");
    assert(foundPayment.isReversed === false, "Payment is not reversed initially");

    // Test filter by method
    const upiFilterRes = await request(TEST_PORT, "GET", "/api/payments?paymentMethod=UPI", undefined, ownerCookies);
    assert(upiFilterRes.status === 200, "GET /api/payments?paymentMethod=UPI succeeds");
    assert(upiFilterRes.body.data.records.some((p: any) => p.id === testPaymentId), "UPI filter includes payment");

    const cashFilterRes = await request(TEST_PORT, "GET", "/api/payments?paymentMethod=CASH&rentRecordId=" + testRentId, undefined, ownerCookies);
    assert(cashFilterRes.status === 200, "GET /api/payments?paymentMethod=CASH succeeds");
    assert(cashFilterRes.body.data.records.length === 0, "CASH filter excludes UPI payment");

    // Test filter by transaction reference
    const refFilterRes = await request(TEST_PORT, "GET", "/api/payments?transactionReference=UPI-TEST-TXN-12345", undefined, ownerCookies);
    assert(refFilterRes.status === 200, "GET /api/payments?transactionReference=... succeeds");
    assert(refFilterRes.body.data.records.some((p: any) => p.id === testPaymentId), "Transaction ref filter matches");

    // -------------------------------------------------------------------------
    // TEST SUITE 5: Payment Summary API (GET /api/payments/summary)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 5] Payment Summary API Aggregations");

    const summaryRes = await request(TEST_PORT, "GET", "/api/payments/summary", undefined, ownerCookies);
    assert(summaryRes.status === 200, "GET /api/payments/summary returns 200 OK");
    assert(summaryRes.body.data.totalCollected >= 3000, "totalCollected reflects non-reversed payment");
    assert(summaryRes.body.data.upiCollection >= 3000, "upiCollection includes UPI payment");
    assert(Array.isArray(summaryRes.body.data.collectionsByMethod), "collectionsByMethod is array");

    // -------------------------------------------------------------------------
    // TEST SUITE 6: Payment Details API (GET /api/payments/:id)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 6] Payment Details Retrieval");

    const detailRes = await request(TEST_PORT, "GET", `/api/payments/${testPaymentId}`, undefined, ownerCookies);
    assert(detailRes.status === 200, "GET /api/payments/:id returns 200 OK");
    const pDetail = detailRes.body.data.payment;
    assert(pDetail.id === testPaymentId, "Payment ID matches");
    assert(pDetail.member.fullName === "Anand R. Verma", "Member full name matches");
    assert(pDetail.member.idProofNumberMasked === "XXXXXXXX5544", "KYC ID proof is masked");
    assert(pDetail.rentRecord.id === testRentId, "Associated rent record matches");
    assert(pDetail.balance === 4500, "Remaining rent balance is correctly calculated (₹4,500)");

    // -------------------------------------------------------------------------
    // TEST SUITE 7: Official PDF Receipt Download (GET /api/payments/:id/receipt)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 7] Official PDF Receipt Download");

    const receiptRes = await request(TEST_PORT, "GET", `/api/payments/${testPaymentId}/receipt`, undefined, ownerCookies);
    assert(receiptRes.status === 200, "GET /api/payments/:id/receipt returns 200 OK");
    assert(receiptRes.headers["content-type"] === "application/pdf", "Content-Type is application/pdf");
    const disposition = receiptRes.headers["content-disposition"] || "";
    assert(disposition.includes("attachment"), "Content-Disposition indicates attachment");
    assert(receiptRes.rawBuffer !== undefined && receiptRes.rawBuffer.slice(0, 5).toString("utf8") === "%PDF-", "Binary output is a valid PDF document");

    // -------------------------------------------------------------------------
    // TEST SUITE 8: Controlled Payment Reversal Workflow & Financial Safety
    // -------------------------------------------------------------------------
    console.log("\n[Suite 8] Payment Reversal Lifecycle & Financial Safety");

    // Reversal without reason must be rejected with 400
    const invalidReverseRes = await request(TEST_PORT, "POST", `/api/payments/${testPaymentId}/reverse`, { reason: "" }, ownerCookies);
    assert(invalidReverseRes.status === 400, "Reversal without reason is rejected with 400");

    // Execute valid reversal
    const validReverseRes = await request(
      TEST_PORT,
      "POST",
      `/api/payments/${testPaymentId}/reverse`,
      {
        reason: "Tenant requested payment reallocation to bank transfer",
        notes: "Approved by manager",
      },
      ownerCookies
    );
    assert(validReverseRes.status === 200, "POST /api/payments/:id/reverse returns 200 OK");
    assert(validReverseRes.body.data.payment.isReversed === true, "Payment entity isReversed = true");
    assert(validReverseRes.body.data.reversal.reversalReason === "Tenant requested payment reallocation to bank transfer", "Reversal reason saved in audit log");
    assert(validReverseRes.body.data.reversal.remainingBalance === 7500, "Rent balance restored to full ₹7,500");

    // Duplicate reversal attempt must be rejected
    const duplicateReverseRes = await request(
      TEST_PORT,
      "POST",
      `/api/payments/${testPaymentId}/reverse`,
      { reason: "Attempting duplicate reversal" },
      ownerCookies
    );
    assert(duplicateReverseRes.status === 400, "Duplicate reversal rejected with 400 PAYMENT_ALREADY_REVERSED");

    // Verify summary excludes reversed payment
    const postReverseSummaryRes = await request(TEST_PORT, "GET", "/api/payments/summary", undefined, ownerCookies);
    assert(postReverseSummaryRes.status === 200, "GET /api/payments/summary post-reversal returns 200");
    // The ₹3,000 must be subtracted from the active total collections
    assert(postReverseSummaryRes.body.data.upiCollection <= summaryRes.body.data.upiCollection - 3000, "Reversed payment excluded from collection total");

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
  console.log(`  PHASE 7E TEST SUMMARY: ${passedAssertions}/${totalAssertions} PASSED (${Math.round((passedAssertions / totalAssertions) * 100)}%)`);
  console.log("==================================================================\n");

  if (passedAssertions !== totalAssertions) {
    process.exit(1);
  }
}

runPhase7eTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
