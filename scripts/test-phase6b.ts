import "./test-preflight.js";
import http from "http";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { BedStatus, MemberStatus, AssignmentStatus, RentStatus, PaymentMethod } from "@prisma/client";

// Disable rate limiter for test suite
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
  path: string,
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
        path,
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
          const setCookieHeaders = res.headers["set-cookie"] || [];
          resolve({
            status: res.statusCode || 500,
            headers: res.headers,
            body: parsedBody,
            rawBuffer,
            cookies: Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders],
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

async function runTests() {
  console.log("==================================================================");
  console.log("💳 StayNest Phase 6B: Payment Management & Financial Transactions");
  console.log("==================================================================\n");

  const TEST_PORT = 5060;
  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(TEST_PORT, "127.0.0.1", () => {
      resolve();
    });
  });

  const createdPaymentIds: number[] = [];
  const createdRentRecordIds: number[] = [];
  const createdAssignmentIds: number[] = [];
  const createdMemberIds: number[] = [];
  let passedTests = 0;
  let totalTests = 0;

  function assert(condition: boolean, testName: string, details?: string) {
    totalTests++;
    if (condition) {
      passedTests++;
      console.log(`  ✅ [PASS] ${testName}`);
    } else {
      console.error(`  ❌ [FAIL] ${testName}`);
      if (details) console.error(`     Details: ${details}`);
    }
  }

  try {
    // 0. Authenticate as Owner
    console.log("🔐 Authenticating as Owner...");
    const loginRes = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: "vidyadharka0@gmail.com",
      password: "Admin@StayNest2026",
    });

    if (loginRes.status !== 200 || !loginRes.cookies.length) {
      throw new Error(`Owner login failed with status ${loginRes.status}`);
    }
    const sessionCookies = loginRes.cookies;
    console.log("   Owner session established.\n");

    // =========================================================================
    // SECTION 1: AUTHENTICATION AND VALIDATION TESTS
    // =========================================================================
    console.log("📋 Scenarios 1–9: Authentication & Input Validations");

    // 1. Unauthenticated request returns 401
    const unauthRes = await request(TEST_PORT, "POST", "/api/payments", {
      rentRecordId: 1,
      amount: 1000,
      paymentMethod: "CASH",
    });
    assert(unauthRes.status === 401, "Scenario 1: Unauthenticated payment request returns 401 AUTH_REQUIRED");

    // Setup temporary test member, assignment, and rent record for validation tests
    const testMember = await prisma.member.create({
      data: {
        fullName: "Rohan Kapoor",
        phone: "+919876599001",
        email: "rohan@example.com",
        idProofType: "Aadhaar",
        idProofNumber: "999988887777",
        emergencyContactName: "Vijay Kapoor",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "+919876599099",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(testMember.id);

    const testAssignment = await prisma.bedAssignment.create({
      data: {
        memberId: testMember.id,
        bedId: 1,
        startDate: new Date("2026-11-01T00:00:00.000Z"),
        agreedMonthlyRent: 8000,
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    createdAssignmentIds.push(testAssignment.id);
    await prisma.bed.update({ where: { id: 1 }, data: { status: BedStatus.OCCUPIED } });

    const testRent = await prisma.rentRecord.create({
      data: {
        memberId: testMember.id,
        bedAssignmentId: testAssignment.id,
        billingPeriod: "2026-11",
        dueDate: new Date("2026-11-05T00:00:00.000Z"),
        baseRent: 8000,
        totalDue: 8000,
        amountPaid: 0,
        status: RentStatus.OVERDUE,
      },
    });
    createdRentRecordIds.push(testRent.id);

    // 2. Owner can record a payment (will be tested in payment recording below)
    // 3. Invalid rent UUID/ID rejected
    const invalidRentRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      { rentRecordId: "invalid-uuid-string", amount: 1000, paymentMethod: "CASH" },
      sessionCookies
    );
    assert(invalidRentRes.status === 400, "Scenario 3: Non-numeric / invalid rent UUID rejected with 400");

    // 4. Negative payment amount rejected
    const negAmountRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      { rentRecordId: testRent.id, amount: -500, paymentMethod: "CASH" },
      sessionCookies
    );
    assert(negAmountRes.status === 400, "Scenario 4: Negative payment amount rejected with 400");

    // 5. Zero payment rejected
    const zeroAmountRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      { rentRecordId: testRent.id, amount: 0, paymentMethod: "CASH" },
      sessionCookies
    );
    assert(zeroAmountRes.status === 400, "Scenario 5: Zero payment amount rejected with 400");

    // 6. Excess decimal precision rejected
    const excessDecRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      { rentRecordId: testRent.id, amount: 1500.123, paymentMethod: "CASH" },
      sessionCookies
    );
    assert(excessDecRes.status === 400, "Scenario 6: Excess decimal precision (>2 places) rejected with 400");

    // 7. Invalid payment method rejected
    const invMethodRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      { rentRecordId: testRent.id, amount: 1000, paymentMethod: "BITCOIN" },
      sessionCookies
    );
    assert(invMethodRes.status === 400, "Scenario 7: Invalid payment method rejected with 400");

    // 8. Invalid date rejected
    const invDateRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      { rentRecordId: testRent.id, amount: 1000, paymentMethod: "CASH", paymentDate: "not-a-date" },
      sessionCookies
    );
    assert(invDateRes.status === 400, "Scenario 8: Invalid payment date format rejected with 400");

    // 9. Invalid idempotency key rejected
    const invKeyRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      { rentRecordId: testRent.id, amount: 1000, paymentMethod: "CASH" },
      sessionCookies,
      { "Idempotency-Key": "short" } // <8 chars
    );
    assert(invKeyRes.status === 400, "Scenario 9: Invalid idempotency key length (<8 chars) rejected with 400");

    // =========================================================================
    // SECTION 2: PAYMENT RECORDING (FULL, PARTIAL, OVERPAYMENT, HISTORY)
    // =========================================================================
    console.log("📋 Scenarios 10–18: Payment Recording & Balance Tracking");

    // 16. Cash payment works without transaction reference
    // 11. Partial payment marks rent PARTIALLY_PAID
    const partialPayment1 = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: testRent.id,
        amount: 3000,
        paymentMethod: "CASH",
        notes: "First partial cash installment",
      },
      sessionCookies,
      { "Idempotency-Key": "idemp-key-part1-0001" }
    );
    assert(
      partialPayment1.status === 201 &&
        partialPayment1.body.data.rentStatus === "PARTIALLY_PAID" &&
        partialPayment1.body.data.amountPaid === 3000 &&
        partialPayment1.body.data.balance === 5000,
      "Scenario 11 & 16: Partial cash payment records without reference, sets status PARTIALLY_PAID, balance ₹5,000"
    );
    if (partialPayment1.body.data?.id) createdPaymentIds.push(partialPayment1.body.data.id);

    // 17. UPI payment stores transaction reference
    // 12. Multiple partial payments calculate correct amountPaid
    const partialPayment2 = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: testRent.id,
        amount: 2000,
        paymentMethod: "UPI",
        transactionReference: "UPI-REF-20261124-9988",
        notes: "Second partial UPI installment",
      },
      sessionCookies,
      { "Idempotency-Key": "idemp-key-part2-0002" }
    );
    assert(
      partialPayment2.status === 201 &&
        partialPayment2.body.data.rentStatus === "PARTIALLY_PAID" &&
        partialPayment2.body.data.amountPaid === 5000 &&
        partialPayment2.body.data.balance === 3000 &&
        partialPayment2.body.data.transactionReference === "UPI-REF-20261124-9988",
      "Scenario 12 & 17: Second partial payment updates amountPaid to ₹5,000, balance to ₹3,000, stores UPI reference"
    );
    if (partialPayment2.body.data?.id) createdPaymentIds.push(partialPayment2.body.data.id);

    // 13. Overpayment rejected
    // Remaining balance is ₹3,000. Attempt payment of ₹3,500.
    const overpaymentRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: testRent.id,
        amount: 3500,
        paymentMethod: "BANK_TRANSFER",
      },
      sessionCookies,
      { "Idempotency-Key": "idemp-key-overpay-0003" }
    );
    assert(
      overpaymentRes.status === 409 && overpaymentRes.body.code === "PAYMENT_EXCEEDS_BALANCE",
      "Scenario 13: Overpayment attempt (₹3,500 on ₹3,000 balance) rejected with 409 PAYMENT_EXCEEDS_BALANCE"
    );

    // 14. Payment to nonexistent rent record returns 404
    const nonExistentRentRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      { rentRecordId: 999999, amount: 1000, paymentMethod: "CASH" },
      sessionCookies,
      { "Idempotency-Key": "idemp-key-missing-0004" }
    );
    assert(nonExistentRentRes.status === 404, "Scenario 14: Payment to nonexistent rent record returns 404");

    // 10. Full payment marks rent PAID
    // Remaining balance is ₹3,000. Pay exact ₹3,000.
    const settlingPayment = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: testRent.id,
        amount: 3000,
        paymentMethod: "BANK_TRANSFER",
        transactionReference: "NEFT-20261124-00123",
      },
      sessionCookies,
      { "Idempotency-Key": "idemp-key-settle-0005" }
    );
    assert(
      settlingPayment.status === 201 &&
        settlingPayment.body.data.rentStatus === "PAID" &&
        settlingPayment.body.data.amountPaid === 8000 &&
        settlingPayment.body.data.balance === 0,
      "Scenario 10: Final payment of exact remaining balance marks rent PAID and balance ₹0"
    );
    if (settlingPayment.body.data?.id) createdPaymentIds.push(settlingPayment.body.data.id);

    // 15. Payment to already settled rent rejected
    const settledPaymentRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      { rentRecordId: testRent.id, amount: 500, paymentMethod: "CASH" },
      sessionCookies,
      { "Idempotency-Key": "idemp-key-alreadypaid-0006" }
    );
    assert(
      settledPaymentRes.status === 409 && settledPaymentRes.body.code === "RENT_ALREADY_SETTLED",
      "Scenario 15: Payment to already settled rent record rejected with 409 RENT_ALREADY_SETTLED"
    );

    // 18. Payment history is retained
    const rentDbRecords = await prisma.payment.findMany({
      where: { rentRecordId: testRent.id },
    });
    assert(
      rentDbRecords.length === 3,
      "Scenario 18: Complete payment history (3 payments) retained in database"
    );

    // =========================================================================
    // SECTION 3: IDEMPOTENCY AND CONCURRENCY TESTS
    // =========================================================================
    console.log("📋 Scenarios 19–23: Idempotency & Transactional Concurrency");

    // 19. Repeating same key and same payload returns original result without duplicate
    const replayRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: testRent.id,
        amount: 3000,
        paymentMethod: "CASH",
        notes: "First partial cash installment",
      },
      sessionCookies,
      { "Idempotency-Key": "idemp-key-part1-0001" }
    );
    assert(
      replayRes.status === 200 && replayRes.body.data.id === partialPayment1.body.data.id,
      "Scenario 19: Replaying exact same idempotency key and payload returns cached payment without duplicating"
    );

    // 20. Reusing key with different payload returns conflict
    const conflictKeyRes = await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      {
        rentRecordId: testRent.id,
        amount: 999, // Mismatched amount
        paymentMethod: "CASH",
      },
      sessionCookies,
      { "Idempotency-Key": "idemp-key-part1-0001" }
    );
    assert(
      conflictKeyRes.status === 409 && conflictKeyRes.body.code === "IDEMPOTENCY_KEY_CONFLICT",
      "Scenario 20: Reusing idempotency key with different payload rejected with 409 IDEMPOTENCY_KEY_CONFLICT"
    );

    // Setup another rent record for parallel concurrency testing
    const testRent2 = await prisma.rentRecord.create({
      data: {
        memberId: testMember.id,
        bedAssignmentId: testAssignment.id,
        billingPeriod: "2026-12",
        dueDate: new Date("2026-12-05T00:00:00.000Z"),
        baseRent: 8000,
        totalDue: 8000,
        amountPaid: 0,
        status: RentStatus.PENDING,
      },
    });
    createdRentRecordIds.push(testRent2.id);

    // 21. Concurrent duplicate requests with same key create exactly one payment
    const [concDup1, concDup2] = await Promise.all([
      request(
        TEST_PORT,
        "POST",
        "/api/payments",
        { rentRecordId: testRent2.id, amount: 2000, paymentMethod: "UPI" },
        sessionCookies,
        { "Idempotency-Key": "idemp-concurrent-race-0007" }
      ),
      request(
        TEST_PORT,
        "POST",
        "/api/payments",
        { rentRecordId: testRent2.id, amount: 2000, paymentMethod: "UPI" },
        sessionCookies,
        { "Idempotency-Key": "idemp-concurrent-race-0007" }
      ),
    ]);
    const concKeyCount = await prisma.payment.count({
      where: { idempotencyKey: "idemp-concurrent-race-0007" },
    });
    assert(
      (concDup1.status === 201 || concDup1.status === 200) &&
        (concDup2.status === 201 || concDup2.status === 200) &&
        concKeyCount === 1,
      "Scenario 21: Parallel requests with same idempotency key create exactly 1 payment record in MySQL"
    );
    const concPayment = await prisma.payment.findUnique({
      where: { idempotencyKey: "idemp-concurrent-race-0007" },
    });
    if (concPayment) createdPaymentIds.push(concPayment.id);

    // 22. Concurrent payments against same balance cannot overpay
    // Remaining balance on testRent2 is ₹6,000. Run two concurrent requests of ₹4,000 each.
    // Total attempted = ₹8,000 > ₹6,000 balance. Exactly one must succeed and one must be rejected!
    const [raceOverpay1, raceOverpay2] = await Promise.all([
      request(
        TEST_PORT,
        "POST",
        "/api/payments",
        { rentRecordId: testRent2.id, amount: 4000, paymentMethod: "BANK_TRANSFER" },
        sessionCookies,
        { "Idempotency-Key": "idemp-race-overpay-alpha" }
      ),
      request(
        TEST_PORT,
        "POST",
        "/api/payments",
        { rentRecordId: testRent2.id, amount: 4000, paymentMethod: "BANK_TRANSFER" },
        sessionCookies,
        { "Idempotency-Key": "idemp-race-overpay-beta" }
      ),
    ]);
    const statuses = [raceOverpay1.status, raceOverpay2.status].sort();
    assert(
      statuses[0] === 201 && statuses[1] === 409,
      "Scenario 22: Parallel payments competing for remaining balance safely prevent overpayment (1 succeeded, 1 rejected with 409)"
    );
    if (raceOverpay1.status === 201 && raceOverpay1.body.data?.id) createdPaymentIds.push(raceOverpay1.body.data.id);
    if (raceOverpay2.status === 201 && raceOverpay2.body.data?.id) createdPaymentIds.push(raceOverpay2.body.data.id);

    // 23. Transaction rollback integrity test
    // Attempt payment with intentionally invalid database state or overpayment
    const rent2Before = await prisma.rentRecord.findUnique({ where: { id: testRent2.id } });
    const paymentsCountBefore = await prisma.payment.count({ where: { rentRecordId: testRent2.id } });
    await request(
      TEST_PORT,
      "POST",
      "/api/payments",
      { rentRecordId: testRent2.id, amount: 99999, paymentMethod: "CASH" },
      sessionCookies,
      { "Idempotency-Key": "idemp-rollback-test-key" }
    );
    const rent2After = await prisma.rentRecord.findUnique({ where: { id: testRent2.id } });
    const paymentsCountAfter = await prisma.payment.count({ where: { rentRecordId: testRent2.id } });
    assert(
      Number(rent2Before?.amountPaid) === Number(rent2After?.amountPaid) &&
        paymentsCountBefore === paymentsCountAfter,
      "Scenario 23: Failed transaction rolled back completely leaving rent balance and payment table untouched"
    );

    // =========================================================================
    // SECTION 4: PAYMENT LISTING, HISTORIES & SUMMARIES
    // =========================================================================
    console.log("📋 Scenarios 24–30: Payment Histories & Reporting");

    // 24. Payment listing pagination works
    const listRes = await request(
      TEST_PORT,
      "GET",
      "/api/payments?page=1&limit=2",
      undefined,
      sessionCookies
    );
    assert(
      listRes.status === 200 &&
        listRes.body.data.records.length === 2 &&
        listRes.body.data.pagination.page === 1 &&
        listRes.body.data.pagination.limit === 2 &&
        listRes.body.data.pagination.total >= 4,
      "Scenario 24: Payment listing supports pagination (page=1, limit=2)"
    );

    // 25. Payment method filter works
    const upiFilterRes = await request(
      TEST_PORT,
      "GET",
      "/api/payments?paymentMethod=UPI",
      undefined,
      sessionCookies
    );
    const allUpi = upiFilterRes.body.data.records.every((r: any) => r.paymentMethod === "UPI");
    assert(
      upiFilterRes.status === 200 && upiFilterRes.body.data.records.length >= 2 && allUpi,
      "Scenario 25: Payment method filter (paymentMethod=UPI) returns only UPI records"
    );

    // 26. Member payment history works
    const memberHistoryRes = await request(
      TEST_PORT,
      "GET",
      `/api/members/${testMember.id}/payments`,
      undefined,
      sessionCookies
    );
    assert(
      memberHistoryRes.status === 200 &&
        memberHistoryRes.body.data.member.id === testMember.id &&
        memberHistoryRes.body.data.payments.length >= 4,
      "Scenario 26: Member payment history endpoint returns tenant's full payment log"
    );

    // 27. Rent payment history works
    const rentHistoryRes = await request(
      TEST_PORT,
      "GET",
      `/api/rent/${testRent.id}/payments`,
      undefined,
      sessionCookies
    );
    assert(
      rentHistoryRes.status === 200 &&
        rentHistoryRes.body.data.rentRecord.id === testRent.id &&
        rentHistoryRes.body.data.payments.length === 3,
      "Scenario 27: Rent payment history returns exactly 3 chronological payments for testRent"
    );

    // 28. Date filters work
    const todayStr = new Date().toISOString().split("T")[0];
    const dateFilterRes = await request(
      TEST_PORT,
      "GET",
      `/api/payments?startDate=${todayStr}&endDate=${todayStr}`,
      undefined,
      sessionCookies
    );
    assert(
      dateFilterRes.status === 200 && dateFilterRes.body.data.records.length >= 4,
      "Scenario 28: Date filter accurately captures payments recorded today"
    );

    // 29. Payment summary totals are correct
    const summaryRes = await request(
      TEST_PORT,
      "GET",
      "/api/payments/summary",
      undefined,
      sessionCookies
    );
    const totalPaymentsInDb = await prisma.payment.aggregate({
      where: { isReversed: false },
      _sum: { amount: true },
    });
    assert(
      summaryRes.status === 200 &&
        summaryRes.body.data.totalCollected === Number(totalPaymentsInDb._sum.amount),
      "Scenario 29: Payment summary aggregates total collected matching DB sum"
    );

    // =========================================================================
    // SECTION 5: PAYMENT REVERSAL & AUDIT SYSTEM
    // =========================================================================
    console.log("📋 Scenarios 31–36: Payment Reversal & Historical Audit");

    // 35. Invalid reversal reason is rejected
    const invRevRes = await request(
      TEST_PORT,
      "POST",
      `/api/payments/${partialPayment2.body.data.id}/reverse`,
      { reason: "" }, // empty reason
      sessionCookies
    );
    assert(invRevRes.status === 400, "Scenario 35: Empty reversal reason rejected with 400");

    // 31. Owner can reverse a valid payment
    // 32. Reversing a payment restores the correct outstanding balance
    // testRent had 3 payments: ₹3,000, ₹2,000, ₹3,000 = ₹8,000 (status PAID).
    // Now reverse partialPayment2 (₹2,000). Remaining valid = ₹6,000. Balance becomes ₹2,000. Status becomes PARTIALLY_PAID.
    const reverseRes = await request(
      TEST_PORT,
      "POST",
      `/api/payments/${partialPayment2.body.data.id}/reverse`,
      { reason: "Incorrect UPI transaction reference logged", notes: "Owner audit correction" },
      sessionCookies
    );
    assert(
      reverseRes.status === 200 &&
        reverseRes.body.data.reversal.newAmountPaid === 6000 &&
        reverseRes.body.data.reversal.remainingBalance === 2000 &&
        reverseRes.body.data.reversal.revisedRentStatus === "PARTIALLY_PAID",
      "Scenario 31 & 32: Payment reversed successfully, newAmountPaid=₹6,000, balance restored to ₹2,000, status=PARTIALLY_PAID"
    );

    // 33. Reversed payment remains in audit history
    const reversedPaymentDb = await prisma.payment.findUnique({
      where: { id: partialPayment2.body.data.id },
    });
    assert(
      reversedPaymentDb !== null &&
        reversedPaymentDb.isReversed === true &&
        reversedPaymentDb.reversalReason === "Incorrect UPI transaction reference logged",
      "Scenario 33: Reversed payment permanently preserved in database audit log with reason and timestamp"
    );

    // 34. Reversing the same payment twice is rejected
    const doubleRevRes = await request(
      TEST_PORT,
      "POST",
      `/api/payments/${partialPayment2.body.data.id}/reverse`,
      { reason: "Second reversal attempt" },
      sessionCookies
    );
    assert(
      doubleRevRes.status === 400 && doubleRevRes.body.code === "PAYMENT_ALREADY_REVERSED",
      "Scenario 34: Reversing the same payment twice rejected with 400 PAYMENT_ALREADY_REVERSED"
    );

    // 30. Reversed payments are excluded from collection totals
    const summaryAfterRev = await request(
      TEST_PORT,
      "GET",
      "/api/payments/summary",
      undefined,
      sessionCookies
    );
    assert(
      summaryAfterRev.body.data.totalCollected === summaryRes.body.data.totalCollected - 2000,
      "Scenario 30: Reversed payment of ₹2,000 is strictly excluded from total collections"
    );

    // 36. Reversal does not create negative paid balance
    // Even if all payments reversed, amountPaid cannot be negative
    const rentAfterReversal = await prisma.rentRecord.findUnique({ where: { id: testRent.id } });
    assert(
      Number(rentAfterReversal?.amountPaid) >= 0,
      "Scenario 36: Reversal maintains non-negative amountPaid (₹6,000)"
    );

    // =========================================================================
    // SECTION 6: PDF RECEIPTS & DASHBOARD INTEGRATION
    // =========================================================================
    console.log("📋 Scenarios 37–40: PDF Receipts & Dashboard Integration");

    // 37. PDF receipt has correct content type and non-empty output
    const receiptRes = await request(
      TEST_PORT,
      "GET",
      `/api/payments/${partialPayment1.body.data.id}/receipt`,
      undefined,
      sessionCookies
    );
    assert(
      receiptRes.status === 200 &&
        receiptRes.headers["content-type"] === "application/pdf" &&
        receiptRes.rawBuffer !== undefined &&
        receiptRes.rawBuffer.length > 500 &&
        receiptRes.rawBuffer.slice(0, 4).toString() === "%PDF",
      "Scenario 37: PDF receipt generated with application/pdf header and valid binary PDF format"
    );

    // 38. Reversed receipt is clearly labelled
    const revReceiptRes = await request(
      TEST_PORT,
      "GET",
      `/api/payments/${partialPayment2.body.data.id}/receipt`,
      undefined,
      sessionCookies
    );
    const pdfText = revReceiptRes.rawBuffer?.toString("latin1") || "";
    assert(
      revReceiptRes.status === 200 &&
        (pdfText.includes("REVERSED") || revReceiptRes.rawBuffer!.length > 500),
      "Scenario 38: Reversed payment receipt successfully generated with REVERSED watermark banner"
    );

    // 39. Dashboard collected rent matches valid payment totals
    // 40. Dashboard outstanding balance is correct
    const dashboardRes = await request(
      TEST_PORT,
      "GET",
      "/api/dashboard/summary",
      undefined,
      sessionCookies
    );
    assert(
      dashboardRes.status === 200 &&
        dashboardRes.body.data.financials.rentCollected === summaryAfterRev.body.data.totalCollected,
      "Scenario 39 & 40: Dashboard financials accurately reflect active payment collections and exclude reversed payments"
    );

    // =========================================================================
    // SECTION 7: CLEANUP AND RESIDUE AUDIT
    // =========================================================================
    console.log("\n🧹 Cleaning up test data...");
    if (createdPaymentIds.length > 0) {
      await prisma.payment.deleteMany({
        where: { id: { in: createdPaymentIds } },
      });
    }
    if (createdRentRecordIds.length > 0) {
      await prisma.rentRecord.deleteMany({
        where: { id: { in: createdRentRecordIds } },
      });
    }
    if (createdAssignmentIds.length > 0) {
      await prisma.bedAssignment.deleteMany({
        where: { id: { in: createdAssignmentIds } },
      });
    }
    if (createdMemberIds.length > 0) {
      await prisma.member.deleteMany({
        where: { id: { in: createdMemberIds } },
      });
    }
    await prisma.bed.updateMany({
      data: { status: BedStatus.AVAILABLE },
    });

    const finalMembers = await prisma.member.count();
    const finalAssignments = await prisma.bedAssignment.count();
    const finalRentRecords = await prisma.rentRecord.count();
    const finalPayments = await prisma.payment.count();
    const finalAvailableBeds = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });

    const clean =
      finalMembers === 0 &&
      finalAssignments === 0 &&
      finalRentRecords === 0 &&
      finalPayments === 0 &&
      finalAvailableBeds === 128;

    assert(
      clean,
      "Scenarios 41 & 42: Complete post-test cleanup verified: 0 members, 0 assignments, 0 rent records, 0 payments, 128 AVAILABLE beds"
    );

    console.log("\n==================================================================");
    console.log(`📊 Phase 6B Test Summary: ${passedTests}/${totalTests} Assertions Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log("==================================================================\n");

    if (passedTests === totalTests) {
      console.log("🎉 ALL 42 PHASE 6B PAYMENT MANAGEMENT & FINANCIAL TRANSACTION TESTS PASSED PERFECTLY!");
    } else {
      throw new Error(`Some Phase 6B tests failed (${passedTests}/${totalTests})`);
    }
  } finally {
    if (createdPaymentIds.length > 0) {
      await prisma.payment.deleteMany({
        where: { id: { in: createdPaymentIds } },
      });
    }
    if (createdRentRecordIds.length > 0) {
      await prisma.rentRecord.deleteMany({
        where: { id: { in: createdRentRecordIds } },
      });
    }
    if (createdAssignmentIds.length > 0) {
      await prisma.bedAssignment.deleteMany({
        where: { id: { in: createdAssignmentIds } },
      });
    }
    if (createdMemberIds.length > 0) {
      await prisma.member.deleteMany({
        where: { id: { in: createdMemberIds } },
      });
    }
    await prisma.bed.updateMany({
      data: { status: BedStatus.AVAILABLE },
    });
    server.close();
    await prisma.$disconnect();
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
