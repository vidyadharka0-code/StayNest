import "./test-preflight.js";
import http from "http";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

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
  console.log("================================================================");
  console.log("👥 StayNest Phase 5A: Member Registration & Management Tests");
  console.log("================================================================\n");

  const TEST_PORT = 5057;
  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(TEST_PORT, "127.0.0.1", () => {
      resolve();
    });
  });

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
    // TEST 1: Unauthenticated requests return 401
    // =========================================================================
    console.log("📋 Test 1: Unauthenticated Requests Rejection (401)");
    const endpointsToTest = [
      { method: "POST", path: "/api/members", body: { fullName: "Test" } },
      { method: "GET", path: "/api/members" },
      { method: "GET", path: "/api/members/1" },
      { method: "PATCH", path: "/api/members/1", body: { fullName: "Test" } },
      { method: "PATCH", path: "/api/members/1/status", body: { status: "INACTIVE" } },
    ];

    let allRejected401 = true;
    for (const ep of endpointsToTest) {
      const res = await request(TEST_PORT, ep.method, ep.path, ep.body);
      if (res.status !== 401 || res.body.code !== "AUTH_REQUIRED") {
        allRejected401 = false;
        console.error(`   ${ep.method} ${ep.path} returned ${res.status}`);
      }
    }
    assert(
      allRejected401,
      "All 5 Phase 5A endpoints reject unauthenticated access with 401 AUTH_REQUIRED"
    );

    // =========================================================================
    // TEST 2: Owner can register a member
    // =========================================================================
    console.log("\n📋 Test 2: Member Registration (POST /api/members)");
    const member1Data = {
      fullName: "Aarav Sharma",
      phone: "9876543210",
      email: "aarav.sharma@example.com",
      idProofType: "Aadhaar",
      idProofNumber: "123456789012",
      emergencyContactName: "Sunil Sharma",
      emergencyContactRelation: "Father",
      emergencyContactPhone: "9876543211",
    };

    const reg1Res = await request(
      TEST_PORT,
      "POST",
      "/api/members",
      member1Data,
      sessionCookies
    );

    const m1 = reg1Res.body.data?.member;
    if (m1?.id) createdMemberIds.push(m1.id);

    const reg1Valid =
      reg1Res.status === 201 &&
      reg1Res.body.success === true &&
      m1?.fullName === "Aarav Sharma" &&
      m1?.phone === "+919876543210" &&
      m1?.status === "ACTIVE" &&
      m1?.currentAssignment === null;

    assert(
      reg1Valid,
      "POST /api/members registers new member and returns 201 Created with sanitized profile",
      JSON.stringify(reg1Res.body)
    );

    // =========================================================================
    // TEST 3: Invalid registration input returns 400
    // =========================================================================
    console.log("\n📋 Test 3: Invalid Registration Input Validation (400)");
    const res3a = await request(
      TEST_PORT,
      "POST",
      "/api/members",
      { ...member1Data, fullName: "A" }, // name too short (< 2 chars)
      sessionCookies
    );
    const res3b = await request(
      TEST_PORT,
      "POST",
      "/api/members",
      { ...member1Data, phone: "12345" }, // invalid phone
      sessionCookies
    );
    const res3c = await request(
      TEST_PORT,
      "POST",
      "/api/members",
      { ...member1Data, email: "not-an-email" }, // invalid email
      sessionCookies
    );
    const res3d = await request(
      TEST_PORT,
      "POST",
      "/api/members",
      { ...member1Data, emergencyContactPhone: "" }, // missing emergency phone
      sessionCookies
    );

    assert(
      res3a.status === 400 &&
        res3b.status === 400 &&
        res3c.status === 400 &&
        res3d.status === 400,
      "POST /api/members rejects invalid inputs with 400 and validation error details"
    );

    // =========================================================================
    // TEST 4: Duplicate phone/email handling follows actual schema constraints
    // =========================================================================
    console.log("\n📋 Test 4: Duplicate Phone & Email Handling (409)");
    // 4a: Duplicate phone
    const res4a = await request(
      TEST_PORT,
      "POST",
      "/api/members",
      {
        ...member1Data,
        fullName: "Another Person",
        email: "different.email@example.com",
      },
      sessionCookies
    );
    assert(
      res4a.status === 409 && res4a.body.code === "DUPLICATE_PHONE",
      "POST /api/members rejects duplicate phone number with 409 DUPLICATE_PHONE",
      JSON.stringify(res4a.body)
    );

    // 4b: Duplicate email
    const res4b = await request(
      TEST_PORT,
      "POST",
      "/api/members",
      {
        ...member1Data,
        phone: "9876543299", // Different phone
        email: "aarav.sharma@example.com", // Same email as member 1
      },
      sessionCookies
    );
    assert(
      res4b.status === 409 && res4b.body.code === "DUPLICATE_EMAIL",
      "POST /api/members rejects duplicate email address with 409 DUPLICATE_EMAIL",
      JSON.stringify(res4b.body)
    );

    // =========================================================================
    // Register Member 2 & Member 3 for listing and search tests
    // =========================================================================
    const member2Data = {
      fullName: "Rohan Varma",
      phone: "9876543220",
      email: "rohan.varma@example.com",
      idProofType: "PAN",
      idProofNumber: "ABCDE1234F",
      emergencyContactName: "Kavita Varma",
      emergencyContactRelation: "Mother",
      emergencyContactPhone: "9876543221",
    };
    const reg2Res = await request(TEST_PORT, "POST", "/api/members", member2Data, sessionCookies);
    if (reg2Res.body.data?.member?.id) createdMemberIds.push(reg2Res.body.data.member.id);

    const member3Data = {
      fullName: "Vikram Reddy",
      phone: "9876543230",
      email: "vikram.reddy@example.com",
      idProofType: "Aadhaar",
      idProofNumber: "987654321098",
      emergencyContactName: "Ananya Reddy",
      emergencyContactRelation: "Sister",
      emergencyContactPhone: "9876543231",
    };
    const reg3Res = await request(TEST_PORT, "POST", "/api/members", member3Data, sessionCookies);
    if (reg3Res.body.data?.member?.id) createdMemberIds.push(reg3Res.body.data.member.id);

    // =========================================================================
    // TEST 5: Owner can list members
    // =========================================================================
    console.log("\n📋 Test 5: Member Listing (GET /api/members)");
    const listRes = await request(TEST_PORT, "GET", "/api/members", undefined, sessionCookies);
    const membersList = listRes.body.data?.members;
    assert(
      listRes.status === 200 &&
        listRes.body.success === true &&
        Array.isArray(membersList) &&
        membersList.length >= 3,
      `GET /api/members returns 200 with list of registered members (Found: ${membersList?.length})`
    );

    // =========================================================================
    // TEST 6: Pagination works
    // =========================================================================
    console.log("\n📋 Test 6: Pagination Verification");
    const page1Res = await request(
      TEST_PORT,
      "GET",
      "/api/members?page=1&limit=2",
      undefined,
      sessionCookies
    );
    const page2Res = await request(
      TEST_PORT,
      "GET",
      "/api/members?page=2&limit=2",
      undefined,
      sessionCookies
    );

    const p1 = page1Res.body.data;
    const p2 = page2Res.body.data;

    assert(
      page1Res.status === 200 &&
        page2Res.status === 200 &&
        p1.members.length === 2 &&
        p1.page === 1 &&
        p1.limit === 2 &&
        p1.total >= 3 &&
        p2.members.length >= 1 &&
        p2.page === 2,
      `Pagination correctly partitions records (Page 1: ${p1?.members?.length}, Page 2: ${p2?.members?.length}, Total: ${p1?.total})`
    );

    // =========================================================================
    // TEST 7: Name search works
    // =========================================================================
    console.log("\n📋 Test 7: Name Search Filter");
    const searchNameRes = await request(
      TEST_PORT,
      "GET",
      "/api/members?search=Aarav",
      undefined,
      sessionCookies
    );
    const searchNameResults = searchNameRes.body.data?.members;
    assert(
      searchNameRes.status === 200 &&
        searchNameResults?.length === 1 &&
        searchNameResults[0]?.fullName.includes("Aarav"),
      "GET /api/members?search=Aarav accurately filters by member name"
    );

    // =========================================================================
    // TEST 8: Phone search works
    // =========================================================================
    console.log("\n📋 Test 8: Phone Search Filter");
    const searchPhoneRes = await request(
      TEST_PORT,
      "GET",
      "/api/members?search=9876543220",
      undefined,
      sessionCookies
    );
    const searchPhoneResults = searchPhoneRes.body.data?.members;
    assert(
      searchPhoneRes.status === 200 &&
        searchPhoneResults?.length === 1 &&
        searchPhoneResults[0]?.fullName === "Rohan Varma",
      "GET /api/members?search=9876543220 accurately filters by member phone"
    );

    // =========================================================================
    // TEST 9: Member profile returns safe information
    // =========================================================================
    console.log("\n📋 Test 9: Member Profile (GET /api/members/:memberId)");
    const profileRes = await request(
      TEST_PORT,
      "GET",
      `/api/members/${m1.id}`,
      undefined,
      sessionCookies
    );
    const prof = profileRes.body.data?.member;

    const profileValid =
      profileRes.status === 200 &&
      prof?.id === m1.id &&
      prof?.fullName === "Aarav Sharma" &&
      prof?.idProofType === "Aadhaar" &&
      prof?.idProofNumberMasked === "XXXXXXXX9012" &&
      prof?.idProofNumber === undefined && // Raw ID proof is NOT exposed
      prof?.emergencyContactName === "Sunil Sharma" &&
      prof?.emergencyContactPhone === "+919876543211" &&
      prof?.currentAssignment === null &&
      Array.isArray(prof?.assignmentHistory) &&
      prof?.assignmentHistory.length === 0;

    assert(
      profileValid,
      "GET /api/members/:memberId returns safe sanitized profile with masked ID proof and empty assignment history"
    );

    // =========================================================================
    // TEST 10: Non-existent member returns 404
    // =========================================================================
    console.log("\n📋 Test 10: Non-Existent Member Handling (404)");
    const res10a = await request(
      TEST_PORT,
      "GET",
      "/api/members/999999",
      undefined,
      sessionCookies
    );
    const res10b = await request(
      TEST_PORT,
      "GET",
      "/api/members/invalid-id",
      undefined,
      sessionCookies
    );
    const res10c = await request(
      TEST_PORT,
      "PATCH",
      "/api/members/999999",
      { fullName: "Test" },
      sessionCookies
    );

    assert(
      res10a.status === 404 && res10b.status === 404 && res10c.status === 404,
      "Invalid or non-existent member IDs correctly return 404 Not Found"
    );

    // =========================================================================
    // TEST 11: Member updates work (PATCH /api/members/:memberId & status)
    // =========================================================================
    console.log("\n📋 Test 11: Member Updates & Status Transitions");
    // 11a: Update fields
    const patchRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/members/${m1.id}`,
      {
        fullName: "Aarav S. Sharma",
        emergencyContactRelation: "Guardian",
      },
      sessionCookies
    );
    assert(
      patchRes.status === 200 &&
        patchRes.body.data?.member?.fullName === "Aarav S. Sharma" &&
        patchRes.body.data?.member?.emergencyContactRelation === "Guardian",
      "PATCH /api/members/:memberId successfully updates editable fields"
    );

    // 11b: Deactivate member without active assignment (safe)
    const statusRes1 = await request(
      TEST_PORT,
      "PATCH",
      `/api/members/${m1.id}/status`,
      { status: "INACTIVE" },
      sessionCookies
    );
    assert(
      statusRes1.status === 200 && statusRes1.body.data?.member?.status === "INACTIVE",
      "PATCH /api/members/:memberId/status deactivates unassigned member to INACTIVE"
    );

    // 11c: Reactivate member
    const statusRes2 = await request(
      TEST_PORT,
      "PATCH",
      `/api/members/${m1.id}/status`,
      { status: "ACTIVE" },
      sessionCookies
    );
    assert(
      statusRes2.status === 200 && statusRes2.body.data?.member?.status === "ACTIVE",
      "PATCH /api/members/:memberId/status reactivates member to ACTIVE"
    );

    // =========================================================================
    // TEST 12: Invalid updates are rejected
    // =========================================================================
    console.log("\n📋 Test 12: Invalid Update Payload Rejection (400)");
    const res12a = await request(
      TEST_PORT,
      "PATCH",
      `/api/members/${m1.id}`,
      {}, // Empty body
      sessionCookies
    );
    const res12b = await request(
      TEST_PORT,
      "PATCH",
      `/api/members/${m1.id}`,
      { phone: "invalid-phone-num" }, // Invalid phone format
      sessionCookies
    );
    const res12c = await request(
      TEST_PORT,
      "PATCH",
      `/api/members/${m1.id}/status`,
      { status: "SUSPENDED" }, // Invalid status enum
      sessionCookies
    );

    assert(
      res12a.status === 400 && res12b.status === 400 && res12c.status === 400,
      "PATCH rejects empty update payloads, invalid phones, and unsupported status enums with 400"
    );

    // =========================================================================
    // TEST 13: Sensitive ID proof information is not unnecessarily exposed
    // =========================================================================
    console.log("\n📋 Test 13: Sensitive Data Leak Prevention");
    const serializedResponses = JSON.stringify([
      listRes.body,
      reg1Res.body,
      profileRes.body,
      patchRes.body,
    ]);

    const hasNoRawAadhaar = !serializedResponses.includes("123456789012");
    const hasNoRawPan = !serializedResponses.includes("ABCDE1234F");
    const hasNoPasswordHash = !serializedResponses.includes("passwordHash");
    const hasNoToken = !serializedResponses.includes("tokenVersion");

    assert(
      hasNoRawAadhaar && hasNoRawPan && hasNoPasswordHash && hasNoToken,
      "Raw ID proof numbers, password hashes, and tokens are never leaked in member API responses"
    );

    // =========================================================================
    // TEST 14: Registration does not allocate a bed or change bed availability
    // =========================================================================
    console.log("\n📋 Test 14: Zero Bed Allocation Verification (Phase 5A Isolation)");
    const summaryRes = await request(
      TEST_PORT,
      "GET",
      "/api/dashboard/summary",
      undefined,
      sessionCookies
    );
    const s = summaryRes.body.data;

    const bedsAvailableCount = await prisma.bed.count({ where: { status: "AVAILABLE" } });
    const bedsOccupiedCount = await prisma.bed.count({ where: { status: "OCCUPIED" } });
    const assignmentsCount = await prisma.bedAssignment.count();

    const noBedsChanged =
      s.totalBeds === 128 &&
      s.availableBeds === 128 &&
      s.occupiedBeds === 0 &&
      s.occupancyPercentage === 0 &&
      bedsAvailableCount === 128 &&
      bedsOccupiedCount === 0 &&
      assignmentsCount === 0;

    assert(
      noBedsChanged,
      "Member registration does not allocate any bed; all 128 beds remain AVAILABLE and 0 assignments exist"
    );

    // =========================================================================
    // TEST 15: Existing inventory remains intact & Test Cleanup
    // =========================================================================
    console.log("\n📋 Test 15: Database Cleanup & Inventory Integrity");
    // Clean up created test members
    await prisma.member.deleteMany({
      where: { id: { in: createdMemberIds } },
    });

    const remainingMembersCount = await prisma.member.count();
    const floorsCount = await prisma.floor.count();
    const roomsCount = await prisma.room.count();
    const bedsCount = await prisma.bed.count();

    const cleanupSuccessful =
      remainingMembersCount === 0 &&
      floorsCount === 4 &&
      roomsCount === 36 &&
      bedsCount === 128;

    assert(
      cleanupSuccessful,
      `All test members cleaned up successfully (Members remaining: ${remainingMembersCount}, Inventory: 4 floors, 36 rooms, 128 beds)`
    );

    console.log("\n================================================================");
    console.log(`📊 Phase 5A Test Summary: ${passedTests}/${totalTests} Assertions Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log("================================================================\n");

    if (passedTests === totalTests) {
      console.log("🎉 ALL 15 PHASE 5A MEMBER MANAGEMENT TESTS PASSED PERFECTLY!");
    } else {
      throw new Error(`Some Phase 5A tests failed (${passedTests}/${totalTests})`);
    }
  } finally {
    // Ensure cleanup runs even on unexpected failure
    if (createdMemberIds.length > 0) {
      await prisma.member.deleteMany({
        where: { id: { in: createdMemberIds } },
      });
    }
    server.close();
    await prisma.$disconnect();
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
