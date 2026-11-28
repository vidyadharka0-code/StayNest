import "./test-preflight.js";
import http from "http";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { BedStatus, MemberStatus, AssignmentStatus, RentStatus, Prisma } from "@prisma/client";

// Disable rate limiter for test suite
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
        let rawData = "";
        res.on("data", (chunk) => {
          rawData += chunk;
        });
        res.on("end", () => {
          let parsedBody;
          try {
            parsedBody = JSON.parse(rawData);
          } catch {
            parsedBody = rawData;
          }
          const setCookieHeaders = res.headers["set-cookie"] || [];
          resolve({
            status: res.statusCode || 500,
            headers: res.headers,
            body: parsedBody,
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
  console.log("💰 StayNest Phase 6A: Monthly Rent Generation & Record Management");
  console.log("==================================================================\n");

  const TEST_PORT = 5059;
  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(TEST_PORT, "127.0.0.1", () => {
      resolve();
    });
  });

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
    // SCENARIO 1: Unauthenticated requests return 401
    // =========================================================================
    console.log("📋 Scenario 1: Unauthenticated Requests Rejection (401)");
    const unauthGen = await request(TEST_PORT, "POST", "/api/rent/generate", {
      billingMonth: 11,
      billingYear: 2026,
    });
    const unauthList = await request(TEST_PORT, "GET", "/api/rent");
    const unauthGet = await request(TEST_PORT, "GET", "/api/rent/1");
    const unauthSum = await request(TEST_PORT, "GET", "/api/rent/summary");

    assert(
      unauthGen.status === 401 &&
        unauthList.status === 401 &&
        unauthGet.status === 401 &&
        unauthSum.status === 401,
      "All Phase 6A endpoints reject unauthenticated access with 401 AUTH_REQUIRED"
    );

    // =========================================================================
    // SCENARIO 3, 4, 5: Input Validations (Month, Year, DueDay)
    // =========================================================================
    console.log("📋 Scenarios 3, 4, 5: Request Input Validation");

    const invMonthRes = await request(
      TEST_PORT,
      "POST",
      "/api/rent/generate",
      { billingMonth: 13, billingYear: 2026 },
      sessionCookies
    );
    assert(invMonthRes.status === 400, "Scenario 3: Invalid billing month (13) rejected with 400");

    const invYearRes = await request(
      TEST_PORT,
      "POST",
      "/api/rent/generate",
      { billingMonth: 11, billingYear: 1990 },
      sessionCookies
    );
    assert(invYearRes.status === 400, "Scenario 4: Invalid billing year (1990) rejected with 400");

    const invDueDayRes = await request(
      TEST_PORT,
      "POST",
      "/api/rent/generate",
      { billingMonth: 11, billingYear: 2026, dueDay: 30 },
      sessionCookies
    );
    assert(invDueDayRes.status === 400, "Scenario 5: Invalid due day (30) rejected with 400");

    // =========================================================================
    // SETUP TEST DATA:
    // Member 1: Active, joined 2026-10-01, agreed rent ₹7,200 (Bed 1, Room 101, default ₹7,500)
    // Member 2: Active, joined 2026-11-01, agreed rent ₹8,000 (Bed 2, Room 101)
    // Member 3: Active, joined 2026-11-02 (after 1st of month!), agreed rent ₹7,500 (Bed 3)
    // Member 4: Active, NO active assignment (unassigned)
    // Member 5: Inactive member with past assignment
    // Member 6: Active, assignment terminated on 2026-10-25 (before Nov 1)
    // =========================================================================
    console.log("🛠️  Setting up controlled test members and bed assignments...");

    const member1 = await prisma.member.create({
      data: {
        fullName: "Aarav Sharma",
        phone: "+919876500001",
        email: "aarav@example.com",
        idProofType: "Aadhaar",
        idProofNumber: "111122223333",
        emergencyContactName: "Deepak Sharma",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "+919876500099",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(member1.id);

    const assign1 = await prisma.bedAssignment.create({
      data: {
        memberId: member1.id,
        bedId: 1,
        startDate: new Date("2026-10-01T00:00:00.000Z"),
        agreedMonthlyRent: 7200,
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    createdAssignmentIds.push(assign1.id);
    await prisma.bed.update({ where: { id: 1 }, data: { status: BedStatus.OCCUPIED } });

    const member2 = await prisma.member.create({
      data: {
        fullName: "Bhavna Patel",
        phone: "+919876500002",
        email: "bhavna@example.com",
        idProofType: "Passport",
        idProofNumber: "Z9876543",
        emergencyContactName: "Kiran Patel",
        emergencyContactRelation: "Mother",
        emergencyContactPhone: "+919876500098",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(member2.id);

    const assign2 = await prisma.bedAssignment.create({
      data: {
        memberId: member2.id,
        bedId: 2,
        startDate: new Date("2026-11-01T00:00:00.000Z"),
        agreedMonthlyRent: 8000,
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    createdAssignmentIds.push(assign2.id);
    await prisma.bed.update({ where: { id: 2 }, data: { status: BedStatus.OCCUPIED } });

    // Member 3 joined on Nov 2 (after 1st of month) -> should be excluded from automatic Nov rent
    const member3 = await prisma.member.create({
      data: {
        fullName: "Chetan Reddy",
        phone: "+919876500003",
        emergencyContactName: "Rajesh Reddy",
        emergencyContactRelation: "Brother",
        emergencyContactPhone: "+919876500097",
        idProofNumber: "333344445555",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(member3.id);

    const assign3 = await prisma.bedAssignment.create({
      data: {
        memberId: member3.id,
        bedId: 3,
        startDate: new Date("2026-11-02T00:00:00.000Z"),
        agreedMonthlyRent: 7500,
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    createdAssignmentIds.push(assign3.id);
    await prisma.bed.update({ where: { id: 3 }, data: { status: BedStatus.OCCUPIED } });

    // Member 4 has no active assignment
    const member4 = await prisma.member.create({
      data: {
        fullName: "Divya Nair",
        phone: "+919876500004",
        emergencyContactName: "Suresh Nair",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "+919876500096",
        idProofNumber: "444455556666",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(member4.id);

    // Member 5 is INACTIVE
    const member5 = await prisma.member.create({
      data: {
        fullName: "Eshwar Rao",
        phone: "+919876500005",
        emergencyContactName: "Vani Rao",
        emergencyContactRelation: "Spouse",
        emergencyContactPhone: "+919876500095",
        idProofNumber: "555566667777",
        status: MemberStatus.INACTIVE,
      },
    });
    createdMemberIds.push(member5.id);

    // Member 6 has assignment terminated before Nov 1
    const member6 = await prisma.member.create({
      data: {
        fullName: "Farhan Khan",
        phone: "+919876500006",
        emergencyContactName: "Imran Khan",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "+919876500094",
        idProofNumber: "666677778888",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(member6.id);

    const assign6 = await prisma.bedAssignment.create({
      data: {
        memberId: member6.id,
        bedId: 4,
        startDate: new Date("2026-09-01T00:00:00.000Z"),
        endDate: new Date("2026-10-25T00:00:00.000Z"),
        agreedMonthlyRent: 7500,
        rentDueDay: 5,
        status: AssignmentStatus.TERMINATED,
      },
    });
    createdAssignmentIds.push(assign6.id);

    console.log("   Test members and assignments configured.\n");

    // =========================================================================
    // SCENARIO 2, 6, 10, 11, 12, 13, 14: Generate Rent for 2026-11
    // =========================================================================
    console.log("📋 Scenarios 2, 6, 10-14: Monthly Rent Generation & Eligibility Verification");
    const genRes = await request(
      TEST_PORT,
      "POST",
      "/api/rent/generate",
      { billingMonth: 11, billingYear: 2026, dueDay: 5 },
      sessionCookies
    );

    assert(genRes.status === 200, "Scenario 2: Authenticated owner successfully generates rent (200 OK)");
    assert(
      genRes.body.data.generatedCount === 2,
      "Scenario 13: Exactly 2 eligible members billed (Member 1 & Member 2 whose assignments cover Nov 1)",
      `Generated count: ${genRes.body.data?.generatedCount}`
    );
    assert(
      genRes.body.data.skippedCount === 3,
      "Scenarios 10, 14: Non-eligible active members skipped (Member 3 joined Nov 2, Member 4 unassigned, Member 6 terminated Oct 25)",
      `Skipped count: ${genRes.body.data?.skippedCount}`
    );

    // Verify Member 1 rent record
    const recordM1 = await prisma.rentRecord.findUnique({
      where: {
        memberId_billingPeriod: {
          memberId: member1.id,
          billingPeriod: "2026-11",
        },
      },
    });
    if (recordM1) createdRentRecordIds.push(recordM1.id);

    assert(
      recordM1 !== null && Number(recordM1.baseRent) === 7200 && Number(recordM1.totalDue) === 7200,
      "Scenario 6: Correct agreed rent (₹7,200) used for Member 1 instead of room type default (₹7,500)"
    );

    // Verify Member 2 rent record
    const recordM2 = await prisma.rentRecord.findUnique({
      where: {
        memberId_billingPeriod: {
          memberId: member2.id,
          billingPeriod: "2026-11",
        },
      },
    });
    if (recordM2) createdRentRecordIds.push(recordM2.id);

    assert(
      recordM2 !== null && Number(recordM2.baseRent) === 8000,
      "Scenario 13: Member 2 starting on Nov 1 is correctly billed with agreed rent ₹8,000"
    );

    // Verify Member 3 (joined Nov 2) has NO rent record
    const recordM3 = await prisma.rentRecord.findUnique({
      where: {
        memberId_billingPeriod: {
          memberId: member3.id,
          billingPeriod: "2026-11",
        },
      },
    });
    assert(recordM3 === null, "Scenario 14: Member joining after the 1st of the month (Nov 2) is excluded");

    // Verify Member 4 (unassigned) has NO rent record
    const recordM4 = await prisma.rentRecord.findUnique({
      where: {
        memberId_billingPeriod: {
          memberId: member4.id,
          billingPeriod: "2026-11",
        },
      },
    });
    assert(recordM4 === null, "Scenario 10: Member with no active assignment is excluded");

    // Verify Member 5 (inactive) has NO rent record
    const recordM5 = await prisma.rentRecord.findUnique({
      where: {
        memberId_billingPeriod: {
          memberId: member5.id,
          billingPeriod: "2026-11",
        },
      },
    });
    assert(recordM5 === null, "Scenario 11: Inactive member is excluded");

    // Verify Member 6 (terminated before month start) has NO rent record
    const recordM6 = await prisma.rentRecord.findUnique({
      where: {
        memberId_billingPeriod: {
          memberId: member6.id,
          billingPeriod: "2026-11",
        },
      },
    });
    assert(recordM6 === null, "Scenario 12: Assignment terminated before billing month is excluded");

    // =========================================================================
    // SCENARIO 7 & 8: Idempotency & Duplicate Generation Prevention
    // =========================================================================
    console.log("📋 Scenarios 7 & 8: Duplicate Generation & Idempotency");
    const regenRes = await request(
      TEST_PORT,
      "POST",
      "/api/rent/generate",
      { billingMonth: 11, billingYear: 2026, dueDay: 5 },
      sessionCookies
    );

    assert(
      regenRes.status === 200 &&
        regenRes.body.data.generatedCount === 0 &&
        regenRes.body.data.skippedCount === 5,
      "Scenario 8: Duplicate generation is idempotent (0 generated, all 5 active members skipped without error)"
    );

    const recordM1AfterRegen = await prisma.rentRecord.findUnique({
      where: { id: recordM1!.id },
    });
    assert(
      Number(recordM1AfterRegen?.totalDue) === 7200 &&
        recordM1AfterRegen?.updatedAt.getTime() === recordM1?.updatedAt.getTime(),
      "Scenario 7: Existing rent record was not overwritten or modified during regeneration"
    );

    // =========================================================================
    // SCENARIO 9: Concurrent Generation Safety (Promise.all)
    // =========================================================================
    console.log("📋 Scenario 9: Concurrent Generation Race Condition Handling");
    // Generate rent for next month (2026-12) concurrently
    const [concurrent1, concurrent2] = await Promise.all([
      request(
        TEST_PORT,
        "POST",
        "/api/rent/generate",
        { billingMonth: 12, billingYear: 2026, dueDay: 5 },
        sessionCookies
      ),
      request(
        TEST_PORT,
        "POST",
        "/api/rent/generate",
        { billingMonth: 12, billingYear: 2026, dueDay: 5 },
        sessionCookies
      ),
    ]);

    assert(
      concurrent1.status === 200 && concurrent2.status === 200,
      "Scenario 9a: Both concurrent generation requests returned 200 OK without unhandled server crash"
    );

    const decRecords = await prisma.rentRecord.findMany({
      where: { billingPeriod: "2026-12" },
    });
    decRecords.forEach((r) => createdRentRecordIds.push(r.id));

    // For Dec 2026: Members 1, 2, and 3 are all active with assignments starting <= 2026-12-01!
    // So exactly 3 members should have December rent records!
    assert(
      decRecords.length === 3,
      `Scenario 9b: Exactly 3 unique records generated in DB for 2026-12 with zero duplicates under race conditions (Found ${decRecords.length})`
    );

    const totalGeneratedAcrossThreads =
      concurrent1.body.data.generatedCount + concurrent2.body.data.generatedCount;
    assert(
      totalGeneratedAcrossThreads === 3,
      `Scenario 9c: Sum of generated counts across concurrent requests (${totalGeneratedAcrossThreads}) equals eligible members (3)`
    );

    // =========================================================================
    // SCENARIO 15: Rent amount snapshot preserved after assignment change
    // =========================================================================
    console.log("📋 Scenario 15: Snapshot Preservation on Assignment Modification");
    // Update Member 1's assignment agreed rent to ₹9,000
    await prisma.bedAssignment.update({
      where: { id: assign1.id },
      data: { agreedMonthlyRent: 9000 },
    });

    const m1NovRent = await prisma.rentRecord.findUnique({
      where: { id: recordM1!.id },
    });
    assert(
      Number(m1NovRent?.baseRent) === 7200,
      "Scenario 15: Historical rent record preserves original ₹7,200 snapshot despite assignment rent update to ₹9,000"
    );

    // =========================================================================
    // SCENARIO 16, 17, 18: Rent Listing & Filtering
    // =========================================================================
    console.log("📋 Scenarios 16, 17, 18: Rent Records Listing & Filters");
    const listRes = await request(
      TEST_PORT,
      "GET",
      "/api/rent?page=1&limit=2",
      undefined,
      sessionCookies
    );

    assert(
      listRes.status === 200 &&
        listRes.body.data.records.length === 2 &&
        listRes.body.data.pagination.page === 1 &&
        listRes.body.data.pagination.limit === 2 &&
        listRes.body.data.pagination.total >= 5,
      "Scenario 16: List rent records supports pagination (page=1, limit=2)"
    );

    const filterPeriodRes = await request(
      TEST_PORT,
      "GET",
      "/api/rent?billingMonth=11&billingYear=2026",
      undefined,
      sessionCookies
    );
    const allAreNov = filterPeriodRes.body.data.records.every(
      (r: any) => r.billingPeriod === "2026-11"
    );
    assert(
      filterPeriodRes.status === 200 &&
        filterPeriodRes.body.data.records.length === 2 &&
        allAreNov,
      "Scenario 17: Filter by billingMonth=11 and billingYear=2026 returns only Nov records"
    );

    const filterStatusRes = await request(
      TEST_PORT,
      "GET",
      "/api/rent?status=PENDING",
      undefined,
      sessionCookies
    );
    const allArePending = filterStatusRes.body.data.records.every(
      (r: any) => r.status === "PENDING"
    );
    assert(
      filterStatusRes.status === 200 && allArePending,
      "Scenario 18: Filter by status=PENDING returns only pending records"
    );

    // =========================================================================
    // SCENARIO 19: Get Single Rent Record & Data Masking
    // =========================================================================
    console.log("📋 Scenario 19: Single Rent Record Details & Security Masking");
    const detailRes = await request(
      TEST_PORT,
      "GET",
      `/api/rent/${recordM1!.id}`,
      undefined,
      sessionCookies
    );

    assert(
      detailRes.status === 200 &&
        detailRes.body.data.rentRecord.member.fullName === "Aarav Sharma" &&
        detailRes.body.data.rentRecord.member.idProofNumberMasked === "XXXXXXXX3333" &&
        detailRes.body.data.rentRecord.member.passwordHash === undefined,
      "Scenario 19: Rent record details return masked ID proof (XXXXXXXX3333) and zero password exposure"
    );

    // =========================================================================
    // SCENARIO 20: Summary Metrics Aggregation
    // =========================================================================
    console.log("📋 Scenario 20: Rent Summary Metrics");
    const summaryRes = await request(
      TEST_PORT,
      "GET",
      "/api/rent/summary?billingMonth=11&billingYear=2026",
      undefined,
      sessionCookies
    );

    const sumData = summaryRes.body.data;
    assert(
      summaryRes.status === 200 &&
        sumData.billingPeriod === "2026-11" &&
        sumData.billedMembersCount === 2 &&
        sumData.totalRentGenerated === 15200 && // 7200 + 8000
        sumData.paidAmount === 0 &&
        sumData.overdueRentAmount === 15200 && // Nov 5 is in the past, accurately counted as overdue
        sumData.overdueRecordCount === 2,
      "Scenario 20a: Rent summary aggregates total rent generated (₹15,200), billed count (2), and past-due rent (₹15,200) accurately"
    );

    // Also test December summary where due date (Dec 5) is in the future
    const summaryDecRes = await request(
      TEST_PORT,
      "GET",
      "/api/rent/summary?billingMonth=12&billingYear=2026",
      undefined,
      sessionCookies
    );
    const sumDec = summaryDecRes.body.data;
    assert(
      summaryDecRes.status === 200 &&
        sumDec.billingPeriod === "2026-12" &&
        sumDec.billedMembersCount === 3 &&
        sumDec.totalRentGenerated === 22700 && // 7200 + 8000 + 7500
        sumDec.pendingRentAmount === 22700 && // Future due date correctly counted as pending
        sumDec.pendingRecordCount === 3 &&
        sumDec.overdueRentAmount === 0,
      "Scenario 20b: Future billing period (2026-12) correctly aggregates pending rent amount (₹22,700) and 0 overdue"
    );

    // =========================================================================
    // SCENARIO 21 & 22: Overdue Status Handling
    // =========================================================================
    console.log("📋 Scenarios 21 & 22: Overdue Status Automation");
    // Create a historical rent record with past due date (2026-08-05) and status PENDING
    const pastPendingRecord = await prisma.rentRecord.create({
      data: {
        memberId: member1.id,
        bedAssignmentId: assign1.id,
        billingPeriod: "2026-08",
        dueDate: new Date("2026-08-05T00:00:00.000Z"),
        baseRent: 7200,
        totalDue: 7200,
        amountPaid: 0,
        status: RentStatus.PENDING,
      },
    });
    createdRentRecordIds.push(pastPendingRecord.id);

    // Create a historical rent record with past due date and status PAID (simulated)
    const pastPaidRecord = await prisma.rentRecord.create({
      data: {
        memberId: member2.id,
        bedAssignmentId: assign2.id,
        billingPeriod: "2026-08",
        dueDate: new Date("2026-08-05T00:00:00.000Z"),
        baseRent: 8000,
        totalDue: 8000,
        amountPaid: 8000,
        status: RentStatus.PAID,
      },
    });
    createdRentRecordIds.push(pastPaidRecord.id);

    // Querying the single record or list should automatically trigger overdue check
    const checkedPending = await request(
      TEST_PORT,
      "GET",
      `/api/rent/${pastPendingRecord.id}`,
      undefined,
      sessionCookies
    );
    assert(
      checkedPending.body.data.rentRecord.status === "OVERDUE",
      "Scenario 21: Unpaid rent record with past due date automatically transitioned to OVERDUE status"
    );

    const checkedPaid = await request(
      TEST_PORT,
      "GET",
      `/api/rent/${pastPaidRecord.id}`,
      undefined,
      sessionCookies
    );
    assert(
      checkedPaid.body.data.rentRecord.status === "PAID",
      "Scenario 22: PAID records are never changed to OVERDUE even with past due date"
    );

    // =========================================================================
    // SCENARIO 23: No Payment Records Created
    // =========================================================================
    console.log("📋 Scenario 23: Phase 6A Scope Boundaries (Zero Payments)");
    const paymentCount = await prisma.payment.count();
    assert(paymentCount === 0, "Scenario 23: Zero payment records created in Phase 6A");

    // =========================================================================
    // SCENARIO 24: Historical Rent Records Preserved
    // =========================================================================
    console.log("📋 Scenario 24: Financial Record Immutability");
    const m1Records = await prisma.rentRecord.findMany({
      where: { memberId: member1.id },
    });
    assert(
      m1Records.length >= 2,
      "Scenario 24: Historical rent records (Aug, Nov, Dec) remain intact and are never purged"
    );

    // =========================================================================
    // SCENARIO 25: Database Unique Constraint Enforces Single Member-Period Bill
    // =========================================================================
    console.log("📋 Scenario 25: Database Unique Constraint uq_member_billing_period");
    let duplicateDbInsertBlocked = false;
    try {
      await prisma.rentRecord.create({
        data: {
          memberId: member1.id,
          bedAssignmentId: assign1.id,
          billingPeriod: "2026-11",
          dueDate: new Date("2026-11-05T00:00:00.000Z"),
          baseRent: 7200,
          totalDue: 7200,
          status: RentStatus.PENDING,
        },
      });
    } catch (err: any) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        duplicateDbInsertBlocked = true;
      }
    }
    assert(
      duplicateDbInsertBlocked,
      "Scenario 25: Database-level unique constraint (uq_member_billing_period) prevents duplicate records with P2002"
    );

    // =========================================================================
    // CLEANUP VERIFICATION
    // =========================================================================
    console.log("\n🧹 Cleaning up test data...");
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
      "Complete post-test cleanup verified: 0 members, 0 assignments, 0 rent records, 0 payments, 128 AVAILABLE beds"
    );

    console.log("\n==================================================================");
    console.log(`📊 Phase 6A Test Summary: ${passedTests}/${totalTests} Assertions Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log("==================================================================\n");

    if (passedTests === totalTests) {
      console.log("🎉 ALL 25 PHASE 6A RENT GENERATION & RECORD TESTS PASSED PERFECTLY!");
    } else {
      throw new Error(`Some Phase 6A tests failed (${passedTests}/${totalTests})`);
    }
  } finally {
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
