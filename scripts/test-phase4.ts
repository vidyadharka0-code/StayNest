import "./test-preflight.js";
import http from "http";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

// Disable rate limiter for testing suite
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
  console.log("🏢 StayNest Phase 4: Floor, Room & Bed Management API Tests");
  console.log("================================================================\n");

  const TEST_PORT = 5056;
  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(TEST_PORT, "127.0.0.1", () => {
      resolve();
    });
  });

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
    // 0. Login as Owner to obtain authentic session cookie
    console.log("🔐 Authenticating as Owner...");
    const loginRes = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: "vidyadharka0@gmail.com",
      password: "Admin@StayNest2026",
    });

    if (loginRes.status !== 200 || !loginRes.cookies.length) {
      throw new Error(`Owner login failed with status ${loginRes.status}: ${JSON.stringify(loginRes.body)}`);
    }

    const sessionCookies = loginRes.cookies;
    console.log("   Owner session established.\n");

    // =========================================================================
    // TEST 1: Unauthenticated access returns 401
    // =========================================================================
    console.log("📋 Test 1: Unauthenticated Access Rejection (401)");
    const endpointsToTest = [
      { method: "GET", path: "/api/floors" },
      { method: "GET", path: "/api/floors/1/rooms" },
      { method: "GET", path: "/api/rooms/1" },
      { method: "GET", path: "/api/rooms/1/beds" },
      { method: "GET", path: "/api/beds/1" },
      { method: "GET", path: "/api/dashboard/summary" },
    ];

    let allRejected401 = true;
    for (const ep of endpointsToTest) {
      const unauthRes = await request(TEST_PORT, ep.method, ep.path);
      if (unauthRes.status !== 401 || unauthRes.body.code !== "AUTH_REQUIRED") {
        allRejected401 = false;
        console.error(`   ${ep.method} ${ep.path} unexpectedly returned ${unauthRes.status}`);
      }
    }
    assert(
      allRejected401,
      "All 6 Phase 4 endpoints reject unauthenticated access with 401 AUTH_REQUIRED"
    );

    // =========================================================================
    // TEST 2: Authenticated owner can retrieve all floors
    // =========================================================================
    console.log("\n📋 Test 2: Authenticated Owner Floor Listing");
    const floorsRes = await request(TEST_PORT, "GET", "/api/floors", undefined, sessionCookies);
    assert(
      floorsRes.status === 200 && floorsRes.body.success === true,
      "GET /api/floors returns 200 OK with success: true"
    );

    // =========================================================================
    // TEST 3: Exactly four configured floors are returned
    // =========================================================================
    console.log("\n📋 Test 3: Exactly 4 Configured Floors Verification");
    const floors = floorsRes.body.data?.floors;
    const floorNumbers = floors?.map((f: any) => f.floorNumber);
    assert(
      Array.isArray(floors) &&
        floors.length === 4 &&
        JSON.stringify(floorNumbers) === JSON.stringify([1, 2, 3, 4]),
      "GET /api/floors returns exactly 4 floors in ascending order (Floors 1, 2, 3, 4)"
    );

    // =========================================================================
    // TEST 4: Each floor contains nine rooms
    // =========================================================================
    console.log("\n📋 Test 4: 9 Rooms Per Floor Verification");
    let allFloorsHave9Rooms = true;
    const floorRoomsMap: Record<number, any[]> = {};

    for (const floor of floors) {
      const roomRes = await request(
        TEST_PORT,
        "GET",
        `/api/floors/${floor.id}/rooms`,
        undefined,
        sessionCookies
      );
      if (
        roomRes.status !== 200 ||
        roomRes.body.data?.rooms?.length !== 9 ||
        roomRes.body.data?.totalRooms !== 9
      ) {
        allFloorsHave9Rooms = false;
      }
      floorRoomsMap[floor.floorNumber] = roomRes.body.data?.rooms || [];
    }
    assert(
      allFloorsHave9Rooms,
      "Every floor contains exactly 9 rooms (Floor 1: 101-109, Floor 2: 201-209, etc.)"
    );

    // =========================================================================
    // TEST 5: Room details return the correct sharing category
    // =========================================================================
    console.log("\n📋 Test 5: Room Sharing Category & Rent Verification");
    let sharingCategoriesCorrect = true;
    for (let f = 1; f <= 4; f++) {
      const rooms = floorRoomsMap[f] || [];
      // Rooms 1-5 (indices 0-4): Four-Sharing, capacity=4, rent=7500
      for (let i = 0; i < 5; i++) {
        const r = rooms[i];
        if (
          !r ||
          r.roomCategory !== "Four-Sharing" ||
          r.sharingCapacity !== 4 ||
          r.configuredMonthlyRent !== 7500
        ) {
          sharingCategoriesCorrect = false;
          console.error(`Mismatch on room ${r?.roomNumber}:`, r);
        }
      }
      // Rooms 6-9 (indices 5-8): Three-Sharing, capacity=3, rent=8000
      for (let i = 5; i < 9; i++) {
        const r = rooms[i];
        if (
          !r ||
          r.roomCategory !== "Three-Sharing" ||
          r.sharingCapacity !== 3 ||
          r.configuredMonthlyRent !== 8000
        ) {
          sharingCategoriesCorrect = false;
          console.error(`Mismatch on room ${r?.roomNumber}:`, r);
        }
      }
    }
    assert(
      sharingCategoriesCorrect,
      "Rooms 1-5 on every floor are Four-Sharing (₹7500); Rooms 6-9 are Three-Sharing (₹8000)"
    );

    // =========================================================================
    // TEST 6: Four-sharing rooms return four beds
    // =========================================================================
    console.log("\n📋 Test 6: Four-Sharing Room Beds Verification");
    // Get room 101 ID
    const room101 = floorRoomsMap[1]?.find((r) => r.roomNumber === "101");
    const room101Res = await request(
      TEST_PORT,
      "GET",
      `/api/rooms/${room101.id}`,
      undefined,
      sessionCookies
    );
    const room101Beds = room101Res.body.data?.room?.beds;
    const room101BedLabels = room101Beds?.map((b: any) => b.bedNumber);
    const room101BedCodes = room101Beds?.map((b: any) => b.bedCode);

    assert(
      room101Res.status === 200 &&
        room101Beds?.length === 4 &&
        JSON.stringify(room101BedLabels) === JSON.stringify(["A", "B", "C", "D"]) &&
        JSON.stringify(room101BedCodes) === JSON.stringify(["101-A", "101-B", "101-C", "101-D"]),
      "Four-sharing room 101 returns exactly 4 beds (101-A, 101-B, 101-C, 101-D)"
    );

    // =========================================================================
    // TEST 7: Three-sharing rooms return three beds
    // =========================================================================
    console.log("\n📋 Test 7: Three-Sharing Room Beds Verification");
    // Get room 106 ID
    const room106 = floorRoomsMap[1]?.find((r) => r.roomNumber === "106");
    const room106Res = await request(
      TEST_PORT,
      "GET",
      `/api/rooms/${room106.id}`,
      undefined,
      sessionCookies
    );
    const room106Beds = room106Res.body.data?.room?.beds;
    const room106BedLabels = room106Beds?.map((b: any) => b.bedNumber);
    const room106BedCodes = room106Beds?.map((b: any) => b.bedCode);

    assert(
      room106Res.status === 200 &&
        room106Beds?.length === 3 &&
        JSON.stringify(room106BedLabels) === JSON.stringify(["A", "B", "C"]) &&
        JSON.stringify(room106BedCodes) === JSON.stringify(["106-A", "106-B", "106-C"]),
      "Three-sharing room 106 returns exactly 3 beds (106-A, 106-B, 106-C)"
    );

    // Also test GET /api/rooms/:roomId/beds endpoint
    const room106BedsDirect = await request(
      TEST_PORT,
      "GET",
      `/api/rooms/${room106.id}/beds`,
      undefined,
      sessionCookies
    );
    assert(
      room106BedsDirect.status === 200 &&
        room106BedsDirect.body.data?.beds?.length === 3 &&
        room106BedsDirect.body.data?.roomNumber === "106",
      "GET /api/rooms/:roomId/beds returns matching bed listings and room metadata"
    );

    // =========================================================================
    // TEST 8: All 128 initial beds are available
    // =========================================================================
    console.log("\n📋 Test 8: All 128 Beds Available Status");
    let totalBedsSum = 0;
    let availableBedsSum = 0;
    let occupiedBedsSum = 0;

    for (const f of floors) {
      totalBedsSum += f.totalBeds;
      availableBedsSum += f.availableBeds;
      occupiedBedsSum += f.occupiedBeds;
    }

    assert(
      totalBedsSum === 128 && availableBedsSum === 128 && occupiedBedsSum === 0,
      `All 128 beds across all floors are AVAILABLE (Available: ${availableBedsSum}, Occupied: ${occupiedBedsSum})`
    );

    // Also check single bed endpoint GET /api/beds/:bedId
    const firstBedId = room101Beds[0].id;
    const singleBedRes = await request(
      TEST_PORT,
      "GET",
      `/api/beds/${firstBedId}`,
      undefined,
      sessionCookies
    );
    assert(
      singleBedRes.status === 200 &&
        singleBedRes.body.data?.bed?.status === "AVAILABLE" &&
        singleBedRes.body.data?.bed?.currentOccupant === null &&
        singleBedRes.body.data?.bed?.room?.roomNumber === "101",
      "GET /api/beds/:bedId returns bed details with AVAILABLE status and null occupant"
    );

    // =========================================================================
    // TEST 9: Invalid floor ID returns 404
    // =========================================================================
    console.log("\n📋 Test 9: Invalid Floor ID (404)");
    const nonExistentFloor = await request(
      TEST_PORT,
      "GET",
      "/api/floors/999/rooms",
      undefined,
      sessionCookies
    );
    const malformedFloor = await request(
      TEST_PORT,
      "GET",
      "/api/floors/invalid-id/rooms",
      undefined,
      sessionCookies
    );
    assert(
      nonExistentFloor.status === 404 && malformedFloor.status === 404,
      "Invalid/non-existent floor ID correctly returns 404 Not Found"
    );

    // =========================================================================
    // TEST 10: Invalid room ID returns 404
    // =========================================================================
    console.log("\n📋 Test 10: Invalid Room ID (404)");
    const nonExistentRoom = await request(
      TEST_PORT,
      "GET",
      "/api/rooms/9999",
      undefined,
      sessionCookies
    );
    const malformedRoom = await request(
      TEST_PORT,
      "GET",
      "/api/rooms/invalid-id",
      undefined,
      sessionCookies
    );
    const nonExistentRoomBeds = await request(
      TEST_PORT,
      "GET",
      "/api/rooms/9999/beds",
      undefined,
      sessionCookies
    );
    assert(
      nonExistentRoom.status === 404 &&
        malformedRoom.status === 404 &&
        nonExistentRoomBeds.status === 404,
      "Invalid/non-existent room ID correctly returns 404 Not Found"
    );

    // =========================================================================
    // TEST 11: Invalid bed ID returns 404
    // =========================================================================
    console.log("\n📋 Test 11: Invalid Bed ID (404)");
    const nonExistentBed = await request(
      TEST_PORT,
      "GET",
      "/api/beds/99999",
      undefined,
      sessionCookies
    );
    const malformedBed = await request(
      TEST_PORT,
      "GET",
      "/api/beds/invalid-id",
      undefined,
      sessionCookies
    );
    assert(
      nonExistentBed.status === 404 && malformedBed.status === 404,
      "Invalid/non-existent bed ID correctly returns 404 Not Found"
    );

    // =========================================================================
    // TEST 12: Dashboard summary returns correct inventory counts
    // =========================================================================
    console.log("\n📋 Test 12: Dashboard Summary Inventory Counts");
    const summaryRes = await request(
      TEST_PORT,
      "GET",
      "/api/dashboard/summary",
      undefined,
      sessionCookies
    );
    const s = summaryRes.body.data;

    const inventoryMatches =
      s?.totalFloors === 4 &&
      s?.totalRooms === 36 &&
      s?.fourSharingRooms === 20 &&
      s?.threeSharingRooms === 16 &&
      s?.fourSharingBeds === 80 &&
      s?.threeSharingBeds === 48 &&
      s?.totalBeds === 128 &&
      s?.availableBeds === 128 &&
      s?.occupiedBeds === 0 &&
      s?.occupancyPercentage === 0;

    assert(
      summaryRes.status === 200 && inventoryMatches,
      "Dashboard summary returns exact inventory counts (4 floors, 36 rooms, 128 beds: 80 4-sharing, 48 3-sharing)"
    );

    // =========================================================================
    // TEST 13: Empty financial records produce zero financial totals
    // =========================================================================
    console.log("\n📋 Test 13: Financial Totals Zero on Empty Records");
    const financialsZero =
      s?.expectedMonthlyRent === 0 &&
      s?.rentCollected === 0 &&
      s?.pendingRent === 0 &&
      s?.openComplaints === 0;

    assert(
      financialsZero,
      "Financial totals and complaints dynamically compute to 0 when no members/payments exist"
    );

    // =========================================================================
    // TEST 14: No sensitive user information is returned
    // =========================================================================
    console.log("\n📋 Test 14: Sensitive Data Leak Prevention");
    const serializedResponses = JSON.stringify([
      floorsRes.body,
      room101Res.body,
      room106Res.body,
      singleBedRes.body,
      summaryRes.body,
    ]);

    const hasNoPasswordHash = !serializedResponses.includes("passwordHash");
    const hasNoPassword = !serializedResponses.includes('"password"');
    const hasNoToken = !serializedResponses.includes("tokenVersion");
    const hasNoIdProof = !serializedResponses.includes("idProofNumber");

    assert(
      hasNoPasswordHash && hasNoPassword && hasNoToken && hasNoIdProof,
      "No password hashes, passwords, token versions, or sensitive ID proof numbers are exposed in API payloads"
    );

    console.log("\n================================================================");
    console.log(`📊 Phase 4 Test Summary: ${passedTests}/${totalTests} Assertions Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log("================================================================\n");

    if (passedTests === totalTests) {
      console.log("🎉 ALL 14 PHASE 4 API TESTS PASSED PERFECTLY!");
    } else {
      throw new Error(`Some Phase 4 tests failed (${passedTests}/${totalTests})`);
    }
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
