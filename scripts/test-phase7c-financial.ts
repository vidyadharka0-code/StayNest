import "./test-preflight.js";
/**
 * StayNest – Phase 7C.1: Financial Accuracy & Payment Audit Test Suite
 *
 * Verifies:
 * 1. Total Payments Received accurately reflects successful, non-reversed payments.
 * 2. Reversed payments are strictly EXCLUDED from successful payment totals.
 * 3. Reversed payments remain visible in transaction history with isReversed: true, reversedAt, and reversalReason.
 * 4. Partial payments update rentRecord amountPaid and balance with exact decimal precision.
 * 5. Reversing a partial payment recalculates amountPaid and restores rent record status.
 * 6. Multiple payments against a single rent record sum accurately without floating-point error.
 * 7. Accurate Last Payment Date reflecting the latest non-reversed payment.
 * 8. Multiple billing periods are tracked accurately.
 * 9. Financial transactions are strictly isolated per member (zero cross-tenant leakage).
 * 10. Clean database teardown maintaining zero residual test data.
 */

import http from "http";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { MemberStatus, AssignmentStatus, BedStatus, RentStatus, PaymentMethod, Prisma } from "@prisma/client";

process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

const TEST_PORT = 5127;

let server: http.Server;
let ownerCookies: string[] = [];
const createdMemberIds: number[] = [];
const createdRentIds: number[] = [];
const createdPaymentIds: number[] = [];
const assignedBedIds: number[] = [];

function request(
  port: number,
  method: string,
  path: string,
  body?: any,
  cookies?: string[]
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: any }> {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : undefined;
    const headers: http.OutgoingHttpHeaders = {
      "Content-Type": "application/json",
    };
    if (payload) {
      headers["Content-Length"] = Buffer.byteLength(payload);
    }
    if (cookies && cookies.length > 0) {
      headers["Cookie"] = cookies.join("; ");
    }

    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path,
        method,
        headers,
      },
      (res) => {
        let rawData = "";
        res.on("data", (chunk) => {
          rawData += chunk;
        });
        res.on("end", () => {
          let parsed: any;
          try {
            parsed = JSON.parse(rawData);
          } catch {
            parsed = rawData;
          }
          resolve({
            status: res.statusCode || 0,
            headers: res.headers,
            body: parsed,
          });
        });
      }
    );

    req.on("error", reject);
    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`  ❌ FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`  ✓ ${message}`);
}

async function runFinancialAudit() {
  console.log("\n==================================================================");
  console.log("  StayNest Phase 7C.1: Financial Accuracy & Reversal Audit");
  console.log("==================================================================\n");

  let passedAssertions = 0;

  try {
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(TEST_PORT, "127.0.0.1", () => resolve());
    });
    console.log(`Test server running on port ${TEST_PORT}`);

    // Authenticate as owner
    const loginRes = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: "vidyadharka0@gmail.com",
      password: process.env.OWNER_PASSWORD || "Admin@StayNest2026",
    });
    assert(loginRes.status === 200, "Owner authenticated successfully");
    passedAssertions++;

    const setCookieHeaders = loginRes.headers["set-cookie"] || [];
    ownerCookies = setCookieHeaders.map((c) => c.split(";")[0]);

    // -------------------------------------------------------------------------
    // Setup 2 Synthetic Members with Controlled Assignments
    // -------------------------------------------------------------------------
    console.log("\n[Setup] Creating isolated synthetic members and bed assignments");

    // Member 1
    const member1 = await prisma.member.create({
      data: {
        fullName: "Financial Audit Member 1",
        phone: "+919876543201",
        email: "fin.member1@example.com",
        idProofType: "Aadhaar",
        idProofNumber: "123456789001",
        emergencyContactName: "Guardian 1",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "+919876543202",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(member1.id);

    // Member 2 (to test cross-member isolation)
    const member2 = await prisma.member.create({
      data: {
        fullName: "Financial Audit Member 2",
        phone: "+919876543203",
        email: "fin.member2@example.com",
        idProofType: "PAN",
        idProofNumber: "ABCDE1234F",
        emergencyContactName: "Guardian 2",
        emergencyContactRelation: "Mother",
        emergencyContactPhone: "+919876543204",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(member2.id);

    // Assign Member 1 to Bed 101-A
    const bed101A = await prisma.bed.findUniqueOrThrow({ where: { bedCode: "101-A" } });
    const assign1 = await prisma.bedAssignment.create({
      data: {
        bedId: bed101A.id,
        memberId: member1.id,
        startDate: new Date("2026-09-01"),
        agreedMonthlyRent: new Prisma.Decimal("7500.00"),
        securityDeposit: new Prisma.Decimal("15000.00"),
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    await prisma.bed.update({ where: { id: bed101A.id }, data: { status: BedStatus.OCCUPIED } });
    assignedBedIds.push(bed101A.id);

    // Create a Rent Record for Member 1 (September 2026: ₹7,500.00)
    const rentRecord1 = await prisma.rentRecord.create({
      data: {
        memberId: member1.id,
        bedAssignmentId: assign1.id,
        billingPeriod: "2026-09",
        baseRent: 7500,
        totalDue: 7500,
        amountPaid: 0,
        status: RentStatus.PENDING,
        dueDate: new Date("2026-09-05T00:00:00.000Z"),
      },
    });
    createdRentIds.push(rentRecord1.id);

    // -------------------------------------------------------------------------
    // SUITE 1: Initial Empty Financial State
    // -------------------------------------------------------------------------
    console.log("\n[Suite 1] Initial Member Financial History Verification");

    const initPayRes = await request(
      TEST_PORT,
      "GET",
      `/api/members/${member1.id}/payments`,
      undefined,
      ownerCookies
    );
    assert(initPayRes.status === 200, "GET /api/members/:id/payments returns 200 OK");
    passedAssertions++;
    assert(initPayRes.body.data.payments.length === 0, "Initial payments array is empty");
    passedAssertions++;
    assert(
      initPayRes.body.data.summary.totalPaymentsReceived === 0,
      "Initial totalPaymentsReceived is ₹0.00"
    );
    passedAssertions++;
    assert(
      initPayRes.body.data.summary.lastPaymentDate === null,
      "Initial lastPaymentDate is null"
    );
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 2: Partial Payment Processing & Accurate Status Calculation
    // -------------------------------------------------------------------------
    console.log("\n[Suite 2] Partial Payment Recording & Balance Precision");

    // Partial payment: ₹3,000.00 via UPI on 2026-09-03
    const pay1Res = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: rentRecord1.id,
        amount: 3000.0,
        paymentMethod: "UPI",
        transactionReference: "UPI-TXN-PARTIAL-1",
        paymentDate: "2026-09-03",
        notes: "Partial rent payment",
      },
      ownerCookies
    );
    assert(pay1Res.status === 201, "Partial payment recorded successfully (201 Created)");
    passedAssertions++;
    const pay1Id = pay1Res.body.data.id;
    createdPaymentIds.push(pay1Id);

    assert(pay1Res.body.data.amount === 3000, "Payment amount is ₹3,000.00");
    passedAssertions++;
    assert(pay1Res.body.data.amountPaid === 3000, "Rent record total amountPaid updated to ₹3,000.00");
    passedAssertions++;
    assert(pay1Res.body.data.balance === 4500, "Remaining rent balance is exactly ₹4,500.00");
    passedAssertions++;
    assert(pay1Res.body.data.rentStatus === "PARTIALLY_PAID", "Rent status transitioned to PARTIALLY_PAID");
    passedAssertions++;

    // Verify member payment summary after partial payment
    const memberPay1Res = await request(
      TEST_PORT,
      "GET",
      `/api/members/${member1.id}/payments`,
      undefined,
      ownerCookies
    );
    assert(memberPay1Res.status === 200, "Member payment endpoint returns updated ledger");
    passedAssertions++;
    assert(
      memberPay1Res.body.data.summary.totalPaymentsReceived === 3000,
      "totalPaymentsReceived accurately reflects ₹3,000.00"
    );
    passedAssertions++;
    assert(
      memberPay1Res.body.data.summary.lastPaymentDate === "2026-09-03",
      "lastPaymentDate accurately set to '2026-09-03'"
    );
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 3: Authorized Payment Reversal & Ledger Restoration
    // -------------------------------------------------------------------------
    console.log("\n[Suite 3] Payment Reversal & Exclusion from Financial Totals");

    // Reverse the partial payment
    const reverseRes = await request(
      TEST_PORT,
      "POST",
      `/api/payments/${pay1Id}/reverse`,
      {
        reason: "Accidental double-entry reversal test",
      },
      ownerCookies
    );
    assert(reverseRes.status === 200, "Payment reversed successfully (200 OK)");
    passedAssertions++;
    assert(reverseRes.body.data.payment.isReversed === true, "Payment marked isReversed: true");
    passedAssertions++;
    assert(reverseRes.body.data.reversal.newAmountPaid === 0, "Rent record amountPaid restored to ₹0.00");
    passedAssertions++;

    // Inspect member payments after reversal
    const postReversalRes = await request(
      TEST_PORT,
      "GET",
      `/api/members/${member1.id}/payments`,
      undefined,
      ownerCookies
    );
    assert(postReversalRes.status === 200, "Member payments retrieved post-reversal");
    passedAssertions++;

    // Reversed payment MUST remain visible in history
    assert(postReversalRes.body.data.payments.length === 1, "Reversed payment remains permanently in history");
    passedAssertions++;
    const reversedItem = postReversalRes.body.data.payments[0];
    assert(reversedItem.isReversed === true, "Payment item is marked isReversed: true");
    passedAssertions++;
    assert(reversedItem.reversedAt !== null, "Reversal timestamp is present");
    passedAssertions++;
    assert(
      reversedItem.reversalReason === "Accidental double-entry reversal test",
      "Reversal reason is accurately preserved"
    );
    passedAssertions++;

    // Reversed payment MUST be EXCLUDED from totalPaymentsReceived
    assert(
      postReversalRes.body.data.summary.totalPaymentsReceived === 0,
      "Reversed payment is strictly EXCLUDED from totalPaymentsReceived (restored to ₹0.00)"
    );
    passedAssertions++;
    assert(
      postReversalRes.body.data.summary.lastPaymentDate === null,
      "lastPaymentDate excludes reversed payment (returns null when no successful payments exist)"
    );
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 4: Multiple Payments Against One Rent Record (Decimal Precision)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 4] Multiple Payments per Rent Record & Full Settlement");

    // First payment: ₹2,500.50
    const multPay1 = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: rentRecord1.id,
        amount: 2500.5,
        paymentMethod: "CASH",
        paymentDate: "2026-09-04",
        notes: "First installment",
      },
      ownerCookies
    );
    assert(multPay1.status === 201, "First installment ₹2,500.50 recorded");
    passedAssertions++;
    createdPaymentIds.push(multPay1.body.data.id);

    // Second payment: ₹4,999.50 (settling total ₹7,500.00 exactly)
    const multPay2 = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: rentRecord1.id,
        amount: 4999.5,
        paymentMethod: "BANK_TRANSFER",
        transactionReference: "NEFT-FULL-SETTLE",
        paymentDate: "2026-09-05",
        notes: "Final installment",
      },
      ownerCookies
    );
    assert(multPay2.status === 201, "Second installment ₹4,999.50 recorded");
    passedAssertions++;
    createdPaymentIds.push(multPay2.body.data.id);

    assert(multPay2.body.data.amountPaid === 7500, "Rent record amountPaid is exactly ₹7,500.00");
    passedAssertions++;
    assert(multPay2.body.data.balance === 0, "Rent record balance is exactly ₹0.00");
    passedAssertions++;
    assert(multPay2.body.data.rentStatus === "PAID", "Rent record transitioned to PAID");
    passedAssertions++;

    // Check member payment summary
    const settledLedgerRes = await request(
      TEST_PORT,
      "GET",
      `/api/members/${member1.id}/payments`,
      undefined,
      ownerCookies
    );
    assert(
      settledLedgerRes.body.data.summary.totalPaymentsReceived === 7500,
      "totalPaymentsReceived is exactly ₹7,500.00 (₹2,500.50 + ₹4,999.50, excluding reversed ₹3,000)"
    );
    passedAssertions++;
    assert(
      settledLedgerRes.body.data.summary.lastPaymentDate === "2026-09-05",
      "lastPaymentDate accurately matches latest non-reversed payment '2026-09-05'"
    );
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 5: Multiple Billing Periods Tracking
    // -------------------------------------------------------------------------
    console.log("\n[Suite 5] Multiple Billing Periods Tracking");

    // Create October 2026 Rent Record for Member 1 (₹7,500.00)
    const rentRecord2 = await prisma.rentRecord.create({
      data: {
        memberId: member1.id,
        bedAssignmentId: assign1.id,
        billingPeriod: "2026-10",
        baseRent: 7500,
        totalDue: 7500,
        amountPaid: 0,
        status: RentStatus.PENDING,
        dueDate: new Date("2026-10-05T00:00:00.000Z"),
      },
    });
    createdRentIds.push(rentRecord2.id);

    // Pay October rent: ₹7,500.00
    const octPay = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: rentRecord2.id,
        amount: 7500.0,
        paymentMethod: "UPI",
        paymentDate: "2026-10-04",
      },
      ownerCookies
    );
    assert(octPay.status === 201, "October rent payment recorded");
    passedAssertions++;
    createdPaymentIds.push(octPay.body.data.id);

    const multiPeriodRes = await request(
      TEST_PORT,
      "GET",
      `/api/members/${member1.id}/payments`,
      undefined,
      ownerCookies
    );
    assert(
      multiPeriodRes.body.data.summary.totalPaymentsReceived === 15000,
      "Cumulative totalPaymentsReceived across periods is ₹15,000.00 (₹7,500 + ₹7,500)"
    );
    passedAssertions++;
    assert(
      multiPeriodRes.body.data.summary.lastPaymentDate === "2026-10-04",
      "lastPaymentDate updated to October payment '2026-10-04'"
    );
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 6: Cross-Tenant Financial Isolation (No Data Leakage)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 6] Cross-Tenant Isolation Verification");

    // Member 2 has NO payments recorded
    const member2PayRes = await request(
      TEST_PORT,
      "GET",
      `/api/members/${member2.id}/payments`,
      undefined,
      ownerCookies
    );
    assert(member2PayRes.status === 200, "Member 2 payment history retrieved");
    passedAssertions++;
    assert(
      member2PayRes.body.data.payments.length === 0,
      "Member 2 has 0 payments recorded (no leakage from Member 1)"
    );
    passedAssertions++;
    assert(
      member2PayRes.body.data.summary.totalPaymentsReceived === 0,
      "Member 2 totalPaymentsReceived is ₹0.00"
    );
    passedAssertions++;
    assert(
      member2PayRes.body.data.summary.lastPaymentDate === null,
      "Member 2 lastPaymentDate is null"
    );
    passedAssertions++;

    console.log("\n==================================================================");
    console.log(`  FINANCIAL AUDIT SUMMARY: ALL ${passedAssertions}/${passedAssertions} ASSERTIONS PASSED (100%)`);
    console.log("==================================================================\n");
  } finally {
    // Clean up temporary test data in reverse relational order
    console.log("  [Cleanup] Removing temporary financial audit test records...");
    if (createdPaymentIds.length > 0) {
      await prisma.payment.deleteMany({ where: { id: { in: createdPaymentIds } } });
    }
    if (createdRentIds.length > 0) {
      await prisma.rentRecord.deleteMany({ where: { id: { in: createdRentIds } } });
    }
    if (createdMemberIds.length > 0) {
      await prisma.bedAssignment.deleteMany({ where: { memberId: { in: createdMemberIds } } });
      await prisma.member.deleteMany({ where: { id: { in: createdMemberIds } } });
    }
    if (assignedBedIds.length > 0) {
      await prisma.bed.updateMany({
        where: { id: { in: assignedBedIds } },
        data: { status: BedStatus.AVAILABLE },
      });
    }

    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    console.log("  [Cleanup] Database restored to pristine operational state.");
  }
}

runFinancialAudit().catch((err) => {
  console.error("Financial Audit Test Suite Failed:", err);
  process.exit(1);
});
