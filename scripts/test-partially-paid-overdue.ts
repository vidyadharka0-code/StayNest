import "./test-preflight.js";
/**
 * StayNest – Verification Test: Partially Paid & Overdue Rent Lifecycle
 *
 * Verifies:
 * 1. Generate a rent record.
 * 2. Make a partial payment.
 * 3. Simulate due-date passing condition.
 * 4. Verify record is treated as overdue when appropriate.
 * 5. Verify outstanding balance remains correct.
 * 6. Reverse the partial payment.
 * 7. Verify amountPaid and rent status are recalculated correctly.
 * 8. Verify reversed payments are excluded from successful payment totals.
 * 9. Verify historical payment records remain permanently preserved in DB.
 * 10. Check both backend rent summary and payment summary.
 */

import http from "http";
import { prisma } from "../src/config/prisma.js";
import { createApp } from "../src/app.js";
import { RentStatus, BedStatus, PaymentMethod } from "@prisma/client";

const TEST_PORT = 5135;
let server: http.Server;

let passedAssertions = 0;
let totalAssertions = 0;

function assert(condition: boolean, message: string) {
  totalAssertions++;
  if (condition) {
    passedAssertions++;
    console.log(`  \x1b[32m✓\x1b[0m ${message}`);
  } else {
    console.error(`  \x1b[31m✗ FAIL:\x1b[0m ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function request(
  method: string,
  path: string,
  body?: any,
  cookies: string[] = []
): Promise<{ status: number; body: any; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : undefined;
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: TEST_PORT,
        path,
        method,
        headers: {
          ...(payload
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(payload),
              }
            : {}),
          ...(cookies.length > 0 ? { Cookie: cookies.join("; ") } : {}),
        },
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          let parsedBody = data;
          try {
            parsedBody = JSON.parse(data);
          } catch {}
          resolve({ status: res.statusCode || 500, body: parsedBody, headers: res.headers });
        });
      }
    );
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runPartiallyPaidOverdueTest() {
  console.log("\n==================================================================");
  console.log("  StayNest: Partially Paid & Overdue Rent Verification Test");
  console.log("==================================================================\n");

  let testMemberId: number | null = null;
  let testAssignmentId: number | null = null;
  let testRentId: number | null = null;
  let testPaymentId: number | null = null;
  let sessionCookies: string[] = [];

  try {
    // 0. Clean any prior test data and start test server
    await prisma.payment.deleteMany({ where: { member: { email: "rahul.overdue.audit@example.com" } } });
    await prisma.rentRecord.deleteMany({ where: { member: { email: "rahul.overdue.audit@example.com" } } });
    await prisma.bedAssignment.deleteMany({ where: { member: { email: "rahul.overdue.audit@example.com" } } });
    await prisma.member.deleteMany({ where: { email: "rahul.overdue.audit@example.com" } });
    await prisma.bed.updateMany({ data: { status: BedStatus.AVAILABLE } });

    const app = createApp();
    server = await new Promise((resolve) => {
      const srv = app.listen(TEST_PORT, "127.0.0.1", () => resolve(srv));
    });

    // Login owner to acquire auth cookies
    const loginRes = await request("POST", "/api/auth/login", {
      email: "vidyadharka0@gmail.com",
      password: "Admin@StayNest2026",
    });
    assert(loginRes.status === 200, "Owner login successful");
    const rawCookies = loginRes.headers["set-cookie"] || [];
    sessionCookies = rawCookies.map((c) => c.split(";")[0]);

    // 1. Create a synthetic member and bed assignment
    console.log("\n[Step 1] Creating synthetic member and bed assignment...");
    const member = await prisma.member.create({
      data: {
        fullName: "Rahul Varma (Audit)",
        phone: "+919876543399",
        email: "rahul.overdue.audit@example.com",
        idProofType: "Aadhaar",
        idProofNumber: "998877665544",
        emergencyContactName: "Deepak Varma",
        emergencyContactPhone: "+919876543398",
        emergencyContactRelation: "Brother",
        status: "ACTIVE",
      },
    });
    testMemberId = member.id;

    const assignment = await prisma.bedAssignment.create({
      data: {
        memberId: member.id,
        bedId: 1, // Bed 101-A
        startDate: new Date("2026-10-01T00:00:00.000Z"),
        agreedMonthlyRent: 7500.0,
        securityDeposit: 15000.0,
        rentDueDay: 5,
        status: "ACTIVE",
      },
    });
    testAssignmentId = assignment.id;
    await prisma.bed.update({ where: { id: 1 }, data: { status: BedStatus.OCCUPIED } });

    // 2. Generate a rent record with due date in the past (e.g. 2026-10-05)
    console.log("\n[Step 2] Generating rent record with past due date (2026-10-05)...");
    const pastDueDate = new Date("2026-10-05T00:00:00.000Z");
    const rentRecord = await prisma.rentRecord.create({
      data: {
        memberId: member.id,
        bedAssignmentId: assignment.id,
        billingPeriod: "2026-10",
        dueDate: pastDueDate,
        baseRent: 7500.0,
        penaltyAmount: 0.0,
        discountAmount: 0.0,
        totalDue: 7500.0,
        amountPaid: 0.0,
        status: RentStatus.PENDING, // Initial pending state
      },
    });
    testRentId = rentRecord.id;

    // Check rent record via GET /api/rent/:id
    // Note: getRentRecordById triggers updateOverdueRentRecords()!
    const rentFetch1 = await request("GET", `/api/rent/${testRentId}`, undefined, sessionCookies);
    assert(rentFetch1.status === 200, "GET /api/rent/:id returns 200 OK");
    assert(rentFetch1.body.data.rentRecord.totalDue === 7500, "Rent totalDue is 7500");
    assert(rentFetch1.body.data.rentRecord.amountPaid === 0, "Initial amountPaid is 0");
    const outstanding1 = rentFetch1.body.data.rentRecord.totalDue - rentFetch1.body.data.rentRecord.amountPaid;
    assert(outstanding1 === 7500, "Initial calculated outstanding balance (totalDue - amountPaid) is 7500");
    assert(
      rentFetch1.body.data.rentRecord.status === RentStatus.OVERDUE,
      "Unpaid record with past due date is automatically marked OVERDUE upon retrieval"
    );

    // 3. Make a partial payment of ₹3,000
    console.log("\n[Step 3] Recording a partial payment of ₹3,000...");
    const payRes = await request(
      "POST",
      "/api/payments",
      {
        rentRecordId: testRentId,
        memberId: testMemberId,
        amount: 3000,
        paymentMethod: PaymentMethod.UPI,
        referenceNumber: "UPI-AUDIT-PARTIAL-001",
        paymentDate: "2026-10-10",
        notes: "Partial rent payment for October",
      },
      sessionCookies
    );
    assert(payRes.status === 201, "POST /api/payments returns 201 Created for partial payment");
    const paymentData = payRes.body.data.payment || payRes.body.data;
    testPaymentId = paymentData.paymentId || paymentData.id;
    assert(paymentData.amount === 3000, "Payment amount is 3000");
    assert(paymentData.balance === 4500, "Remaining balance returned in payment response is 4500");
    assert(paymentData.rentStatus === RentStatus.PARTIALLY_PAID, "Payment response reports rentStatus = PARTIALLY_PAID");

    // 4. Verify Rent Record state post-partial payment
    console.log("\n[Step 4] Verifying rent record state with partial payment...");
    const rentFetch2 = await request("GET", `/api/rent/${testRentId}`, undefined, sessionCookies);
    assert(rentFetch2.status === 200, "GET /api/rent/:id returns 200 OK post-payment");
    assert(rentFetch2.body.data.rentRecord.amountPaid === 3000, "amountPaid updated to 3000");
    const outstanding2 = rentFetch2.body.data.rentRecord.totalDue - rentFetch2.body.data.rentRecord.amountPaid;
    assert(outstanding2 === 4500, "Remaining calculated balance (totalDue - amountPaid) is exactly 4500");
    assert(rentFetch2.body.data.rentRecord.status === RentStatus.PARTIALLY_PAID, "Status is PARTIALLY_PAID");

    // 5. Check rent summary for 2026-10
    console.log("\n[Step 5] Checking GET /api/rent/summary for 2026-10...");
    const summaryRes1 = await request("GET", "/api/rent/summary?billingYear=2026&billingMonth=10", undefined, sessionCookies);
    assert(summaryRes1.status === 200, "GET /api/rent/summary returns 200 OK");
    const rentSummary1 = summaryRes1.body.data.summary || summaryRes1.body.data;
    assert(rentSummary1.totalRentGenerated === 7500, "totalRentGenerated is 7500");
    assert(rentSummary1.paidAmount === 3000, "paidAmount is 3000");
    assert(rentSummary1.partiallyPaidRecordCount === 1, "partiallyPaidRecordCount is 1");

    // 6. Check payment summary
    console.log("\n[Step 6] Checking GET /api/payments/summary...");
    const paySummaryRes1 = await request("GET", "/api/payments/summary", undefined, sessionCookies);
    assert(paySummaryRes1.status === 200, "GET /api/payments/summary returns 200 OK");
    const paySummary1 = paySummaryRes1.body.data.summary || paySummaryRes1.body.data;
    assert(paySummary1.totalCollected >= 3000, "totalCollected includes partial payment");
    assert(paySummary1.upiCollection >= 3000, "upiCollection includes UPI partial payment");

    // 7. Check member payment history
    console.log("\n[Step 7] Checking GET /api/members/:id/payments...");
    const memberPayRes1 = await request("GET", `/api/members/${testMemberId}/payments`, undefined, sessionCookies);
    assert(memberPayRes1.status === 200, "GET /api/members/:id/payments returns 200 OK");
    assert(memberPayRes1.body.data.summary.totalPaymentsReceived === 3000, "Member summary totalPaymentsReceived is 3000");
    assert(memberPayRes1.body.data.payments.length === 1, "Member has 1 payment in history");

    // 8. Reverse the partial payment
    console.log("\n[Step 8] Reversing the partial payment...");
    const reverseRes = await request(
      "POST",
      `/api/payments/${testPaymentId}/reverse`,
      {
        reason: "Tenant cheque/UPI bounced or disputed by bank",
      },
      sessionCookies
    );
    assert(reverseRes.status === 200, "POST /api/payments/:id/reverse returns 200 OK");
    const revPayment = reverseRes.body.data.payment;
    const revData = reverseRes.body.data.reversal;
    assert(revPayment.isReversed === true, "Payment entity is marked isReversed = true");
    assert(revPayment.reversalReason === "Tenant cheque/UPI bounced or disputed by bank", "Reversal reason saved");
    assert(revData.newAmountPaid === 0, "Rent record newAmountPaid restored to 0 in reversal payload");
    assert(revData.remainingBalance === 7500, "Rent record remainingBalance restored to 7500 in reversal payload");
    assert(
      revData.revisedRentStatus === RentStatus.OVERDUE,
      "Because due date (2026-10-05) is in the past, revised rent status correctly reverts to OVERDUE!"
    );

    // 9. Verify Rent Record post-reversal
    console.log("\n[Step 9] Verifying rent record state post-reversal...");
    const rentFetch3 = await request("GET", `/api/rent/${testRentId}`, undefined, sessionCookies);
    assert(rentFetch3.status === 200, "GET /api/rent/:id returns 200 OK post-reversal");
    assert(rentFetch3.body.data.rentRecord.amountPaid === 0, "amountPaid is 0 after reversal");
    const outstanding3 = rentFetch3.body.data.rentRecord.totalDue - rentFetch3.body.data.rentRecord.amountPaid;
    assert(outstanding3 === 7500, "Calculated balance (totalDue - amountPaid) restored to full 7500");
    assert(rentFetch3.body.data.rentRecord.status === RentStatus.OVERDUE, "Rent record status is OVERDUE");

    // 10. Verify reversed payment exclusion from payment summaries
    console.log("\n[Step 10] Verifying reversed payment exclusion from payment totals...");
    const memberPayRes2 = await request("GET", `/api/members/${testMemberId}/payments`, undefined, sessionCookies);
    assert(memberPayRes2.status === 200, "GET /api/members/:id/payments returns 200 OK");
    assert(
      memberPayRes2.body.data.summary.totalPaymentsReceived === 0,
      "Member summary totalPaymentsReceived strictly excludes reversed payment (0.00)"
    );
    assert(
      memberPayRes2.body.data.summary.lastPaymentDate === null,
      "Member lastPaymentDate is null because the only payment was reversed"
    );
    assert(memberPayRes2.body.data.payments.length === 1, "Historical payment record remains preserved in payments array");
    assert(memberPayRes2.body.data.payments[0].isReversed === true, "Historical record contains isReversed = true");
    assert(memberPayRes2.body.data.payments[0].reversedAt !== null, "Historical record contains reversedAt timestamp");

    // 11. Verify rent summary for 2026-10 post-reversal
    console.log("\n[Step 11] Checking rent summary for 2026-10 post-reversal...");
    const summaryRes2 = await request("GET", "/api/rent/summary?billingYear=2026&billingMonth=10", undefined, sessionCookies);
    assert(summaryRes2.status === 200, "GET /api/rent/summary returns 200 OK post-reversal");
    const rentSummary2 = summaryRes2.body.data.summary || summaryRes2.body.data;
    assert(rentSummary2.totalRentGenerated === 7500, "totalRentGenerated is 7500");
    assert(rentSummary2.paidAmount === 0, "paidAmount is 0 post-reversal");
    assert(rentSummary2.overdueRentAmount === 7500, "overdueRentAmount is 7500");
    assert(rentSummary2.overdueRecordCount === 1, "overdueRecordCount is 1");
    assert(rentSummary2.partiallyPaidRecordCount === 0, "partiallyPaidRecordCount is 0");

    console.log("\n==================================================================");
    console.log(`  PARTIALLY PAID & OVERDUE AUDIT: ALL ${passedAssertions}/${totalAssertions} ASSERTIONS PASSED (100%)`);
    console.log("==================================================================\n");
  } finally {
    // Teardown test data
    console.log("Cleaning up test data...");
    if (testRentId) {
      await prisma.payment.deleteMany({ where: { rentRecordId: testRentId } });
      await prisma.rentRecord.deleteMany({ where: { id: testRentId } });
    }
    if (testAssignmentId) {
      await prisma.bedAssignment.deleteMany({ where: { id: testAssignmentId } });
    }
    if (testMemberId) {
      await prisma.member.deleteMany({ where: { id: testMemberId } });
    }
    await prisma.bed.update({ where: { id: 1 }, data: { status: BedStatus.AVAILABLE } });

    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }
}

runPartiallyPaidOverdueTest().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
