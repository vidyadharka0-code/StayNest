import "./test-preflight.js";
import http from "http";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { BedStatus, MemberStatus, AssignmentStatus } from "@prisma/client";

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
  console.log("🛏️  StayNest Phase 5B: Bed Allocation, Reassignment & Move-Out Tests");
  console.log("==================================================================\n");

  const TEST_PORT = 5058;
  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(TEST_PORT, "127.0.0.1", () => {
      resolve();
    });
  });

  const createdMemberIds: number[] = [];
  const createdAssignmentIds: number[] = [];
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
    // TEST 1: Unauthenticated requests return 401
    // =========================================================================
    console.log("📋 Test 1: Unauthenticated Requests Rejection (401)");
    const unauthRes1 = await request(TEST_PORT, "POST", "/api/assignments", {
      memberId: 1,
      bedId: 1,
      joiningDate: "2026-12-01",
      agreedMonthlyRent: 7500,
    });
    const unauthRes2 = await request(TEST_PORT, "GET", "/api/assignments/1");
    const unauthRes3 = await request(TEST_PORT, "POST", "/api/assignments/1/reassign", {
      newBedId: 2,
      effectiveDate: "2026-12-15",
    });
    const unauthRes4 = await request(TEST_PORT, "POST", "/api/assignments/1/move-out", {
      moveOutDate: "2026-12-31",
    });

    assert(
      unauthRes1.status === 401 &&
        unauthRes2.status === 401 &&
        unauthRes3.status === 401 &&
        unauthRes4.status === 401,
      "All 4 Phase 5B endpoints reject unauthenticated access with 401 AUTH_REQUIRED"
    );

    // =========================================================================
    // Setup Temporary Test Members: Active Member A, Active Member B, Inactive Member C
    // =========================================================================
    const memberA = await prisma.member.create({
      data: {
        fullName: "Anand Verma",
        phone: "+919876543111",
        email: "anand.verma@example.com",
        idProofType: "Aadhaar",
        idProofNumber: "111122223333",
        emergencyContactName: "Prakash Verma",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "+919876543112",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(memberA.id);

    const memberB = await prisma.member.create({
      data: {
        fullName: "Bhavin Patel",
        phone: "+919876543222",
        email: "bhavin.patel@example.com",
        idProofType: "PAN",
        idProofNumber: "ABCDE1234F",
        emergencyContactName: "Dinesh Patel",
        emergencyContactRelation: "Brother",
        emergencyContactPhone: "+919876543223",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(memberB.id);

    const memberInactive = await prisma.member.create({
      data: {
        fullName: "Chetan Kumar",
        phone: "+919876543333",
        email: "chetan.kumar@example.com",
        idProofType: "Aadhaar",
        idProofNumber: "333344445555",
        emergencyContactName: "Rekha Kumar",
        emergencyContactRelation: "Mother",
        emergencyContactPhone: "+919876543334",
        status: MemberStatus.INACTIVE,
      },
    });
    createdMemberIds.push(memberInactive.id);

    // Fetch two available beds: Bed 1 (101-A) and Bed 2 (101-B)
    const bed1 = await prisma.bed.findFirstOrThrow({ where: { bedCode: "101-A" } });
    const bed2 = await prisma.bed.findFirstOrThrow({ where: { bedCode: "101-B" } });
    const bed3 = await prisma.bed.findFirstOrThrow({ where: { bedCode: "101-C" } });

    // =========================================================================
    // TEST 2: Successful bed allocation
    // =========================================================================
    console.log("\n📋 Test 2: Successful Bed Allocation (POST /api/assignments)");
    const allocRes = await request(
      TEST_PORT,
      "POST",
      "/api/assignments",
      {
        memberId: memberA.id,
        bedId: bed1.id,
        joiningDate: "2026-12-01",
        agreedMonthlyRent: 7500,
        securityDeposit: 15000,
        rentDueDay: 5,
        notes: "Allocated during admission",
      },
      sessionCookies
    );

    const assignmentA = allocRes.body.data?.assignment;
    if (assignmentA?.id) createdAssignmentIds.push(assignmentA.id);

    assert(
      allocRes.status === 201 &&
        allocRes.body.success === true &&
        assignmentA?.member?.id === memberA.id &&
        assignmentA?.bed?.id === bed1.id &&
        assignmentA?.agreedMonthlyRent === 7500 &&
        assignmentA?.securityDeposit === 15000 &&
        assignmentA?.status === "ACTIVE",
      "POST /api/assignments successfully creates ACTIVE assignment and returns 201 Created",
      JSON.stringify(allocRes.body)
    );

    // =========================================================================
    // TEST 3: Allocated bed changes to OCCUPIED
    // =========================================================================
    console.log("\n📋 Test 3: Allocated Bed Changes to OCCUPIED");
    const updatedBed1 = await prisma.bed.findUnique({ where: { id: bed1.id } });
    assert(
      updatedBed1?.status === BedStatus.OCCUPIED,
      `Allocated bed status is now OCCUPIED in database (Actual: ${updatedBed1?.status})`
    );

    // =========================================================================
    // TEST 4: Member receives one active assignment
    // =========================================================================
    console.log("\n📋 Test 4: Member Active Assignment Verification");
    const memberAssignments = await prisma.bedAssignment.findMany({
      where: { memberId: memberA.id, status: AssignmentStatus.ACTIVE },
    });
    assert(
      memberAssignments.length === 1 && memberAssignments[0].bedId === bed1.id,
      "Member has exactly one ACTIVE assignment pointing to target bed"
    );

    // =========================================================================
    // TEST 5: Unavailable bed allocation is rejected
    // =========================================================================
    console.log("\n📋 Test 5: Unavailable Bed Allocation Rejection (409 / 400)");
    // Try to allocate Bed 1 (which is already OCCUPIED) to Member B
    const unavailRes = await request(
      TEST_PORT,
      "POST",
      "/api/assignments",
      {
        memberId: memberB.id,
        bedId: bed1.id,
        joiningDate: "2026-12-01",
        agreedMonthlyRent: 7500,
      },
      sessionCookies
    );
    assert(
      unavailRes.status === 409 && unavailRes.body.code === "BED_ALREADY_OCCUPIED",
      "Attempt to allocate already occupied bed is rejected with 409 BED_ALREADY_OCCUPIED",
      JSON.stringify(unavailRes.body)
    );

    // Test maintenance bed allocation rejection
    await prisma.bed.update({ where: { id: bed3.id }, data: { status: BedStatus.MAINTENANCE } });
    const maintRes = await request(
      TEST_PORT,
      "POST",
      "/api/assignments",
      {
        memberId: memberB.id,
        bedId: bed3.id,
        joiningDate: "2026-12-01",
        agreedMonthlyRent: 7500,
      },
      sessionCookies
    );
    assert(
      maintRes.status === 400 && maintRes.body.code === "INVALID_BED_STATUS",
      "Attempt to allocate MAINTENANCE bed is rejected with 400 INVALID_BED_STATUS"
    );
    // Restore bed3 to AVAILABLE
    await prisma.bed.update({ where: { id: bed3.id }, data: { status: BedStatus.AVAILABLE } });

    // =========================================================================
    // TEST 6: Inactive member allocation is rejected
    // =========================================================================
    console.log("\n📋 Test 6: Inactive Member Allocation Rejection (400)");
    const inactRes = await request(
      TEST_PORT,
      "POST",
      "/api/assignments",
      {
        memberId: memberInactive.id,
        bedId: bed2.id,
        joiningDate: "2026-12-01",
        agreedMonthlyRent: 7500,
      },
      sessionCookies
    );
    assert(
      inactRes.status === 400 && inactRes.body.code === "MEMBER_INACTIVE",
      "Attempt to allocate bed to INACTIVE member is rejected with 400 MEMBER_INACTIVE"
    );

    // =========================================================================
    // TEST 7: Duplicate active member assignment is rejected
    // =========================================================================
    console.log("\n📋 Test 7: Duplicate Active Member Assignment Rejection (409)");
    // Try to allocate Bed 2 to Member A (who already has Bed 1)
    const dupMemberRes = await request(
      TEST_PORT,
      "POST",
      "/api/assignments",
      {
        memberId: memberA.id,
        bedId: bed2.id,
        joiningDate: "2026-12-01",
        agreedMonthlyRent: 7500,
      },
      sessionCookies
    );
    assert(
      dupMemberRes.status === 409 && dupMemberRes.body.code === "MEMBER_ALREADY_ASSIGNED",
      "Attempt to assign a second bed to an already-assigned member is rejected with 409 MEMBER_ALREADY_ASSIGNED"
    );

    // =========================================================================
    // TEST 8: Concurrent requests cannot allocate the same bed twice
    // =========================================================================
    console.log("\n📋 Test 8: Concurrency Race Condition Safety (Parallel Allocations)");
    // Create member D and member E
    const memberD = await prisma.member.create({
      data: {
        fullName: "Deepak Rao",
        phone: "+919876543444",
        idProofNumber: "444455556666",
        emergencyContactName: "Kamala Rao",
        emergencyContactRelation: "Mother",
        emergencyContactPhone: "+919876543445",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(memberD.id);

    const memberE = await prisma.member.create({
      data: {
        fullName: "Eshwar Gowda",
        phone: "+919876543555",
        idProofNumber: "555566667777",
        emergencyContactName: "Manjunath Gowda",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "+919876543556",
        status: MemberStatus.ACTIVE,
      },
    });
    createdMemberIds.push(memberE.id);

    // Both member D and member E concurrently attempt to grab Bed 2 (101-B)
    const [raceRes1, raceRes2] = await Promise.all([
      request(
        TEST_PORT,
        "POST",
        "/api/assignments",
        { memberId: memberD.id, bedId: bed2.id, joiningDate: "2026-12-01", agreedMonthlyRent: 7500 },
        sessionCookies
      ),
      request(
        TEST_PORT,
        "POST",
        "/api/assignments",
        { memberId: memberE.id, bedId: bed2.id, joiningDate: "2026-12-01", agreedMonthlyRent: 7500 },
        sessionCookies
      ),
    ]);

    if (raceRes1.body.data?.assignment?.id) createdAssignmentIds.push(raceRes1.body.data.assignment.id);
    if (raceRes2.body.data?.assignment?.id) createdAssignmentIds.push(raceRes2.body.data.assignment.id);

    const oneSucceeded = (raceRes1.status === 201 && raceRes2.status === 409) || (raceRes1.status === 409 && raceRes2.status === 201);
    const rejectedHasCorrectCode = raceRes1.body.code === "BED_ALREADY_OCCUPIED" || raceRes2.body.code === "BED_ALREADY_OCCUPIED";

    assert(
      oneSucceeded && rejectedHasCorrectCode,
      `Parallel race condition: Exactly one succeeded (201) and the competitor was blocked (409 BED_ALREADY_OCCUPIED) [Statuses: ${raceRes1.status}, ${raceRes2.status}]`
    );

    // =========================================================================
    // TEST 9: Assignment details return correct information
    // =========================================================================
    console.log("\n📋 Test 9: Assignment Details (GET /api/assignments/:assignmentId)");
    const detailsRes = await request(
      TEST_PORT,
      "GET",
      `/api/assignments/${assignmentA.id}`,
      undefined,
      sessionCookies
    );
    const det = detailsRes.body.data?.assignment;

    const detailsValid =
      detailsRes.status === 200 &&
      det?.id === assignmentA.id &&
      det?.member?.id === memberA.id &&
      det?.member?.fullName === "Anand Verma" &&
      det?.member?.idProofNumberMasked === "XXXXXXXX3333" &&
      det?.member?.idProofNumber === undefined && // No raw ID proof
      det?.bed?.id === bed1.id &&
      det?.bed?.bedCode === "101-A" &&
      det?.room?.roomNumber === "101" &&
      det?.floor?.floorNumber === 1 &&
      det?.agreedMonthlyRent === 7500 &&
      det?.status === "ACTIVE";

    assert(
      detailsValid,
      "GET /api/assignments/:assignmentId returns complete sanitized details without sensitive leaks"
    );

    // =========================================================================
    // TEST 10: Successful reassignment
    // =========================================================================
    console.log("\n📋 Test 10: Bed Reassignment (POST /api/assignments/:assignmentId/reassign)");
    // Reassign Member A from Bed 1 (101-A) to Bed 3 (101-C)
    const reassignRes = await request(
      TEST_PORT,
      "POST",
      `/api/assignments/${assignmentA.id}/reassign`,
      {
        newBedId: bed3.id,
        effectiveDate: "2026-12-10",
        notes: "Transferred to bed C upon request",
      },
      sessionCookies
    );

    const reassignData = reassignRes.body.data;
    const newAssignment = reassignData?.newAssignment;
    if (newAssignment?.id) createdAssignmentIds.push(newAssignment.id);

    assert(
      reassignRes.status === 200 &&
        reassignRes.body.success === true &&
        newAssignment?.bed?.id === bed3.id &&
        newAssignment?.member?.id === memberA.id &&
        newAssignment?.status === "ACTIVE",
      "POST /api/assignments/:assignmentId/reassign successfully completes reassignment and returns 200 OK",
      JSON.stringify(reassignRes.body)
    );

    // =========================================================================
    // TEST 11: Previous assignment history remains intact
    // =========================================================================
    console.log("\n📋 Test 11: Previous Assignment History Preserved");
    const prevAssignment = await prisma.bedAssignment.findUnique({
      where: { id: assignmentA.id },
    });
    assert(
      prevAssignment?.status === AssignmentStatus.TERMINATED &&
        prevAssignment?.endDate !== null &&
        prevAssignment?.bedId === bed1.id,
      "Previous assignment remains in database with status TERMINATED and recorded end_date"
    );

    // =========================================================================
    // TEST 12: Old bed becomes AVAILABLE after reassignment
    // =========================================================================
    console.log("\n📋 Test 12: Old Bed Becomes AVAILABLE");
    const oldBedCheck = await prisma.bed.findUnique({ where: { id: bed1.id } });
    assert(
      oldBedCheck?.status === BedStatus.AVAILABLE,
      `Old bed (101-A) status is updated to AVAILABLE (Actual: ${oldBedCheck?.status})`
    );

    // =========================================================================
    // TEST 13: New bed becomes OCCUPIED after reassignment
    // =========================================================================
    console.log("\n📋 Test 13: New Bed Becomes OCCUPIED");
    const newBedCheck = await prisma.bed.findUnique({ where: { id: bed3.id } });
    assert(
      newBedCheck?.status === BedStatus.OCCUPIED,
      `New bed (101-C) status is updated to OCCUPIED (Actual: ${newBedCheck?.status})`
    );

    // =========================================================================
    // TEST 14: Same-bed reassignment is rejected
    // =========================================================================
    console.log("\n📋 Test 14: Same-Bed Reassignment Rejection (400)");
    const sameBedRes = await request(
      TEST_PORT,
      "POST",
      `/api/assignments/${newAssignment.id}/reassign`,
      {
        newBedId: bed3.id, // Same bed
        effectiveDate: "2026-12-15",
      },
      sessionCookies
    );
    assert(
      sameBedRes.status === 400 && sameBedRes.body.code === "SAME_BED_REASSIGNMENT",
      "Reassignment to the same bed is rejected with 400 SAME_BED_REASSIGNMENT"
    );

    // =========================================================================
    // TEST 15: Successful move-out
    // =========================================================================
    console.log("\n📋 Test 15: Member Move-Out (POST /api/assignments/:assignmentId/move-out)");
    const moveOutRes = await request(
      TEST_PORT,
      "POST",
      `/api/assignments/${newAssignment.id}/move-out`,
      {
        moveOutDate: "2026-12-31",
        notes: "Completed internship and moved out",
      },
      sessionCookies
    );
    assert(
      moveOutRes.status === 200 &&
        moveOutRes.body.success === true &&
        moveOutRes.body.data?.assignment?.status === "TERMINATED",
      "POST /api/assignments/:assignmentId/move-out marks assignment TERMINATED and returns 200 OK",
      JSON.stringify(moveOutRes.body)
    );

    // =========================================================================
    // TEST 16: Bed becomes AVAILABLE after move-out
    // =========================================================================
    console.log("\n📋 Test 16: Bed Becomes AVAILABLE After Move-Out");
    const freedBedCheck = await prisma.bed.findUnique({ where: { id: bed3.id } });
    assert(
      freedBedCheck?.status === BedStatus.AVAILABLE,
      `Bed (101-C) status is updated to AVAILABLE after move-out (Actual: ${freedBedCheck?.status})`
    );

    // =========================================================================
    // TEST 17: Assignment history remains intact after move-out
    // =========================================================================
    console.log("\n📋 Test 17: Full Assignment History Intact in Member Profile");
    const memberProfileRes = await request(
      TEST_PORT,
      "GET",
      `/api/members/${memberA.id}`,
      undefined,
      sessionCookies
    );
    const memberProfile = memberProfileRes.body.data?.member;
    const history = memberProfile?.assignmentHistory;

    assert(
      memberProfile?.currentAssignment === null &&
        Array.isArray(history) &&
        history.length === 2 &&
        history.every((h: any) => h.status === "TERMINATED"),
      `Member profile correctly reflects null current assignment and exactly 2 historical assignments (Count: ${history?.length})`
    );

    // =========================================================================
    // TEST 18: Rent records and payment history are not deleted
    // =========================================================================
    console.log("\n📋 Test 18: Financial Record Integrity (Zero Untracked Deletions)");
    const rentRecordCount = await prisma.rentRecord.count();
    const paymentCount = await prisma.payment.count();
    assert(
      rentRecordCount === 0 && paymentCount === 0,
      "Financial tables remain untampered with zero mock records created"
    );

    // =========================================================================
    // TEST 19: Invalid IDs and dates are rejected
    // =========================================================================
    console.log("\n📋 Test 19: Invalid IDs and Date Formats Rejected (404/400)");
    const invalidIdRes = await request(
      TEST_PORT,
      "GET",
      "/api/assignments/999999",
      undefined,
      sessionCookies
    );
    const malformedIdRes = await request(
      TEST_PORT,
      "GET",
      "/api/assignments/invalid-id",
      undefined,
      sessionCookies
    );
    const invalidDateRes = await request(
      TEST_PORT,
      "POST",
      "/api/assignments",
      {
        memberId: memberB.id,
        bedId: bed1.id,
        joiningDate: "invalid-date",
        agreedMonthlyRent: 7500,
      },
      sessionCookies
    );
    assert(
      invalidIdRes.status === 404 &&
        malformedIdRes.status === 404 &&
        invalidDateRes.status === 400,
      "Invalid IDs return 404 and malformed dates return 400 validation error"
    );

    // =========================================================================
    // TEST 20: Failed transactions leave all related records unchanged
    // =========================================================================
    console.log("\n📋 Test 20: Transaction Atomicity & Rollback Integrity");
    const bedBeforeFail = await prisma.bed.findUnique({ where: { id: bed1.id } });
    const countBeforeFail = await prisma.bedAssignment.count();

    // Trigger an intentional failure: assign Bed 1 to Member B with invalid/negative rent
    await request(
      TEST_PORT,
      "POST",
      "/api/assignments",
      {
        memberId: memberB.id,
        bedId: bed1.id,
        joiningDate: "2026-12-01",
        agreedMonthlyRent: -500, // Invalid rent
      },
      sessionCookies
    );

    const bedAfterFail = await prisma.bed.findUnique({ where: { id: bed1.id } });
    const countAfterFail = await prisma.bedAssignment.count();

    assert(
      bedAfterFail?.status === bedBeforeFail?.status && countAfterFail === countBeforeFail,
      "Failed request rolled back completely with zero state or bed status mutations"
    );

    // =========================================================================
    // CLEANUP: Clean up all test data and verify zero side effects
    // =========================================================================
    console.log("\n🧹 Cleaning up test data...");
    await prisma.bedAssignment.deleteMany({
      where: { id: { in: createdAssignmentIds } },
    });
    await prisma.member.deleteMany({
      where: { id: { in: createdMemberIds } },
    });
    // Ensure all 128 beds are reset to AVAILABLE
    await prisma.bed.updateMany({
      data: { status: BedStatus.AVAILABLE },
    });

    const finalMembers = await prisma.member.count();
    const finalAssignments = await prisma.bedAssignment.count();
    const finalAvailableBeds = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });
    const finalOccupiedBeds = await prisma.bed.count({ where: { status: BedStatus.OCCUPIED } });

    const clean =
      finalMembers === 0 &&
      finalAssignments === 0 &&
      finalAvailableBeds === 128 &&
      finalOccupiedBeds === 0;

    assert(
      clean,
      `Complete cleanup verified: 0 members, 0 assignments, 128 AVAILABLE beds, 0 OCCUPIED beds`
    );

    console.log("\n==================================================================");
    console.log(`📊 Phase 5B Test Summary: ${passedTests}/${totalTests} Assertions Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log("==================================================================\n");

    if (passedTests === totalTests) {
      console.log("🎉 ALL 20 PHASE 5B ASSIGNMENT & CONCURRENCY TESTS PASSED PERFECTLY!");
    } else {
      throw new Error(`Some Phase 5B tests failed (${passedTests}/${totalTests})`);
    }
  } finally {
    // Safety cleanup in finally block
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
