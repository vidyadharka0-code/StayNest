import "./test-preflight.js";
import http from "http";
import fs from "fs";
import path from "path";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { BedStatus, AssignmentStatus, MemberStatus } from "@prisma/client";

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

async function runPhase7bTests() {
  console.log("\n==================================================================");
  console.log("  StayNest – Phase 7B: Floor, Room & Bed Management UI Tests");
  console.log("==================================================================\n");

  const app = createApp();
  let server: http.Server;
  const port = 5124;

  await new Promise<void>((resolve) => {
    server = app.listen(port, () => {
      console.log(`Test server running on port ${port}\n`);
      resolve();
    });
  });

  let authCookies: string[] = [];
  let testMemberId: number | null = null;
  let testAssignmentId: number | null = null;
  let targetBedId: number | null = null;

  try {
    // -------------------------------------------------------------------------
    // TEST SUITE 1: Frontend Component Hierarchy & Build Verification
    // -------------------------------------------------------------------------
    console.log("[Suite 1] Frontend Inventory Components & Build Verification");

    const frontendDir = path.resolve(process.cwd(), "frontend");
    const componentsDir = path.join(frontendDir, "src", "components");
    const pagesDir = path.join(frontendDir, "src", "pages");
    const servicesDir = path.join(frontendDir, "src", "services");

    // Inventory components
    assert(fs.existsSync(path.join(componentsDir, "inventory", "IsometricBed.tsx")), "IsometricBed.tsx component exists");
    assert(fs.existsSync(path.join(componentsDir, "inventory", "FloorTabs.tsx")), "FloorTabs.tsx component exists");
    assert(fs.existsSync(path.join(componentsDir, "inventory", "FloorSummary.tsx")), "FloorSummary.tsx component exists");
    assert(fs.existsSync(path.join(componentsDir, "inventory", "RoomCard.tsx")), "RoomCard.tsx component exists");
    assert(fs.existsSync(path.join(componentsDir, "inventory", "BedGrid.tsx")), "BedGrid.tsx component exists");
    assert(fs.existsSync(path.join(componentsDir, "inventory", "BedStatusLegend.tsx")), "BedStatusLegend.tsx component exists");

    // Assignment modals
    assert(fs.existsSync(path.join(componentsDir, "assignments", "AssignMemberDialog.tsx")), "AssignMemberDialog.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "assignments", "OccupantDetailsDialog.tsx")), "OccupantDetailsDialog.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "assignments", "MoveOutDialog.tsx")), "MoveOutDialog.tsx exists");

    // Pages
    assert(fs.existsSync(path.join(pagesDir, "FloorsPage.tsx")), "FloorsPage.tsx exists");
    assert(fs.existsSync(path.join(pagesDir, "RoomDetailsPage.tsx")), "RoomDetailsPage.tsx exists");

    // Services
    assert(fs.existsSync(path.join(servicesDir, "floor.service.ts")), "floor.service.ts exists");
    assert(fs.existsSync(path.join(servicesDir, "room.service.ts")), "room.service.ts exists");
    assert(fs.existsSync(path.join(servicesDir, "bed.service.ts")), "bed.service.ts exists");
    assert(fs.existsSync(path.join(servicesDir, "assignment.service.ts")), "assignment.service.ts exists");
    assert(fs.existsSync(path.join(servicesDir, "member.service.ts")), "member.service.ts exists");

    // Production build verification
    const distIndex = path.join(frontendDir, "dist", "index.html");
    assert(fs.existsSync(distIndex), "Production build output dist/index.html verified");

    // -------------------------------------------------------------------------
    // TEST SUITE 2: Security Audit (Zero LocalStorage Tokens & Credentials)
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
    // TEST SUITE 3: Owner Authentication & Session Establishment
    // -------------------------------------------------------------------------
    console.log("\n[Suite 3] Owner Authentication & Protected Route Enforcement");

    const loginRes = await request(
      port,
      "POST",
      "/api/auth/login",
      { email: "vidyadharka0@gmail.com", password: "Admin@StayNest2026" },
      undefined,
      { Origin: "http://localhost:3000" }
    );
    assert(loginRes.status === 200, "Owner login successful with HTTP 200");
    assert(loginRes.body.data.user.role === "OWNER", "User authenticated with OWNER role");
    authCookies = loginRes.cookies;
    assert(authCookies.length > 0, "Received HTTP-only session cookie");

    // -------------------------------------------------------------------------
    // TEST SUITE 4: Floor & Room Inventory Verification
    // -------------------------------------------------------------------------
    console.log("\n[Suite 4] Floor & Room Inventory Verification (36 Rooms, 128 Beds)");

    // 4.1 Exactly 4 floors
    const floorsRes = await request(port, "GET", "/api/floors", undefined, authCookies);
    assert(floorsRes.status === 200, "GET /api/floors returns 200 OK");
    const floors = floorsRes.body.data.floors;
    assert(Array.isArray(floors) && floors.length === 4, "Property confirms exactly 4 floors");

    let totalPropertyRooms = 0;
    let totalPropertyBeds = 0;

    for (let f = 1; f <= 4; f++) {
      const floor = floors.find((fl: any) => fl.floorNumber === f);
      assert(floor !== undefined, `Floor ${f} is present in floor listing`);
      assert(floor.totalRooms === 9, `Floor ${f} contains exactly 9 rooms`);
      assert(floor.totalBeds === 32, `Floor ${f} contains exactly 32 beds (20 four-share + 12 three-share)`);

      totalPropertyRooms += floor.totalRooms;
      totalPropertyBeds += floor.totalBeds;

      // 4.2 Fetch rooms for each floor
      const roomsRes = await request(port, "GET", `/api/floors/${floor.id}/rooms`, undefined, authCookies);
      assert(roomsRes.status === 200, `GET /api/floors/${floor.id}/rooms returns 200 OK`);
      const roomList = roomsRes.body.data.rooms;
      assert(roomList.length === 9, `Floor ${f} returns 9 room items`);

      // Verify room numbering and sharing categories
      for (let r = 1; r <= 9; r++) {
        const expectedRoomNumber = `${f}0${r}`;
        const roomItem = roomList.find((rm: any) => rm.roomNumber === expectedRoomNumber);
        assert(roomItem !== undefined, `Room ${expectedRoomNumber} exists on Floor ${f}`);

        if (r <= 5) {
          assert(roomItem.sharingCapacity === 4, `Room ${expectedRoomNumber} is Four-Sharing (4 beds)`);
          assert(roomItem.configuredMonthlyRent === 7500, `Room ${expectedRoomNumber} default rent is ₹7,500`);
        } else {
          assert(roomItem.sharingCapacity === 3, `Room ${expectedRoomNumber} is Three-Sharing (3 beds)`);
          assert(roomItem.configuredMonthlyRent === 8000, `Room ${expectedRoomNumber} default rent is ₹8,000`);
        }
      }
    }

    assert(totalPropertyRooms === 36, "Total facility room count is exactly 36");
    assert(totalPropertyBeds === 128, "Total facility bed count is exactly 128");

    // -------------------------------------------------------------------------
    // TEST SUITE 5: Room Details & Bed Vector Matrix Verification
    // -------------------------------------------------------------------------
    console.log("\n[Suite 5] Room Details & Bed Vector Matrix (Real DB IDs & Status)");

    // Inspect Room 101 (Four-Sharing)
    const room101Res = await request(port, "GET", "/api/rooms/1", undefined, authCookies);
    assert(room101Res.status === 200, "GET /api/rooms/1 returns 200 OK");
    const room101 = room101Res.body.data.room;
    assert(room101.roomNumber === "101", "Room 101 has correct room number");
    assert(room101.capacity === 4, "Room 101 capacity is 4 beds");
    assert(room101.beds.length === 4, "Room 101 returns exactly 4 bed objects");

    const expectedLabels4 = ["101-A", "101-B", "101-C", "101-D"];
    room101.beds.forEach((b: any, idx: number) => {
      assert(b.id > 0, `Bed ${idx + 1} has real database ID: ${b.id}`);
      assert(expectedLabels4.includes(b.bedCode), `Bed code matches expected format: ${b.bedCode}`);
      assert(b.status === BedStatus.AVAILABLE, `Bed ${b.bedCode} is initially AVAILABLE`);
    });

    targetBedId = room101.beds[0].id; // 101-A

    // Inspect Room 106 (Three-Sharing)
    const room106Res = await request(port, "GET", "/api/rooms/6", undefined, authCookies);
    assert(room106Res.status === 200, "GET /api/rooms/6 returns 200 OK");
    const room106 = room106Res.body.data.room;
    assert(room106.roomNumber === "106", "Room 106 has correct room number");
    assert(room106.capacity === 3, "Room 106 capacity is 3 beds");
    assert(room106.beds.length === 3, "Room 106 returns exactly 3 bed objects");

    const expectedLabels3 = ["106-A", "106-B", "106-C"];
    room106.beds.forEach((b: any) => {
      assert(expectedLabels3.includes(b.bedCode), `Three-sharing bed code verified: ${b.bedCode}`);
    });

    // -------------------------------------------------------------------------
    // TEST SUITE 6: Bed Allocation & Concurrency Conflicts
    // -------------------------------------------------------------------------
    console.log("\n[Suite 6] Bed Allocation & Conflict Enforcement (POST /api/assignments)");

    // 6.1 Register a clean temporary member
    const memberRes = await request(
      port,
      "POST",
      "/api/members",
      {
        fullName: "Rohan Verma",
        phone: "9876541230",
        email: "rohan.verma@example.com",
        idProofType: "Aadhaar",
        idProofNumber: "998877665544",
        emergencyContactName: "Suresh Verma",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "9876541231",
      },
      authCookies
    );
    assert(memberRes.status === 201, "Registered test member successfully (201 Created)");
    testMemberId = memberRes.body.data.member.id;

    // 6.2 Allocate bed 101-A to Rohan Verma
    const assignRes = await request(
      port,
      "POST",
      "/api/assignments",
      {
        memberId: testMemberId,
        bedId: targetBedId,
        startDate: "2026-11-25",
        agreedMonthlyRent: 7500,
        securityDeposit: 15000,
        rentDueDay: 5,
        notes: "Allocated via Phase 7B UI",
      },
      authCookies
    );
    assert(assignRes.status === 201, "Bed 101-A successfully allocated (201 Created)");
    testAssignmentId = assignRes.body.data.assignment.id;

    // 6.3 Verify Bed transitioned to OCCUPIED
    const updatedBedRes = await request(port, "GET", `/api/beds/${targetBedId}`, undefined, authCookies);
    assert(updatedBedRes.status === 200, "GET /api/beds/:id returns 200 OK");
    const updatedBed = updatedBedRes.body.data.bed;
    assert(updatedBed.status === BedStatus.OCCUPIED, "Bed 101-A status is now OCCUPIED");
    assert(updatedBed.currentOccupant !== null, "Bed has an active occupant recorded");
    assert(updatedBed.currentOccupant.fullName === "Rohan Verma", "Occupant name matches Rohan Verma");
    assert(updatedBed.currentOccupant.agreedMonthlyRent === 7500, "Agreed rent is ₹7,500");

    // 6.4 Conflict Check 1: Cannot assign another member to the same occupied bed
    const secondMemberRes = await request(
      port,
      "POST",
      "/api/members",
      {
        fullName: "Amit Kumar",
        phone: "9876541232",
        email: "amit.kumar@example.com",
        idProofType: "PAN",
        idProofNumber: "ABCDE1234F",
        emergencyContactName: "Rajesh Kumar",
        emergencyContactRelation: "Brother",
        emergencyContactPhone: "9876541233",
      },
      authCookies
    );
    const secondMemberId = secondMemberRes.body.data.member.id;

    const conflictBedRes = await request(
      port,
      "POST",
      "/api/assignments",
      {
        memberId: secondMemberId,
        bedId: targetBedId, // same bed
        startDate: "2026-11-25",
        agreedMonthlyRent: 7500,
      },
      authCookies
    );
    assert(conflictBedRes.status === 409, "Allocation to already occupied bed rejected with 409 Conflict");
    assert(conflictBedRes.body.code === "BED_ALREADY_OCCUPIED", "Conflict code is BED_ALREADY_OCCUPIED");

    // 6.5 Conflict Check 2: Cannot allocate a second bed to an already-assigned member
    const anotherBedId = room101.beds[1].id; // 101-B
    const conflictMemberRes = await request(
      port,
      "POST",
      "/api/assignments",
      {
        memberId: testMemberId, // Rohan is already assigned
        bedId: anotherBedId,
        startDate: "2026-11-25",
        agreedMonthlyRent: 7500,
      },
      authCookies
    );
    assert(conflictMemberRes.status === 409, "Second bed allocation to assigned member rejected with 409 Conflict");
    assert(conflictMemberRes.body.code === "MEMBER_ALREADY_ASSIGNED", "Conflict code is MEMBER_ALREADY_ASSIGNED");

    // -------------------------------------------------------------------------
    // TEST SUITE 7: Occupant Details & Member Move-Out Lifecycle
    // -------------------------------------------------------------------------
    console.log("\n[Suite 7] Occupant Details & Member Move-Out Lifecycle");

    // 7.1 Verify Room 101 occupancy metrics dynamically updated
    const room101OccupiedRes = await request(port, "GET", "/api/rooms/1", undefined, authCookies);
    const room101Data = room101OccupiedRes.body.data.room;
    assert(room101Data.occupiedBeds === 1, "Room 101 now has 1 occupied bed");
    assert(room101Data.availableBeds === 3, "Room 101 now has 3 available beds");
    assert(room101Data.occupancyPercentage === 25, "Room 101 occupancy is 25%");

    // 7.2 Process member move-out
    const moveOutRes = await request(
      port,
      "POST",
      `/api/assignments/${testAssignmentId}/move-out`,
      {
        moveOutDate: "2026-11-25",
        notes: "Move out processed via Phase 7B UI verification test",
      },
      authCookies
    );
    assert(moveOutRes.status === 200, "POST /api/assignments/:id/move-out returns 200 OK");
    assert(moveOutRes.body.data.freedBed.status === BedStatus.AVAILABLE, "Freed bed status is AVAILABLE");
    assert(moveOutRes.body.data.assignment.status === AssignmentStatus.TERMINATED, "Assignment status updated to TERMINATED");

    // 7.3 Verify Bed 101-A is once again AVAILABLE
    const bedAfterMoveOut = await request(port, "GET", `/api/beds/${targetBedId}`, undefined, authCookies);
    assert(bedAfterMoveOut.body.data.bed.status === BedStatus.AVAILABLE, "Bed 101-A returned to AVAILABLE status");
    assert(bedAfterMoveOut.body.data.bed.currentOccupant === null, "Bed currentOccupant is now null");

    // 7.4 Historical Assignment Preserved
    const assignmentCheck = await prisma.bedAssignment.findUnique({
      where: { id: testAssignmentId! },
    });
    assert(assignmentCheck !== null, "Historical assignment record permanently preserved in MySQL");
    assert(assignmentCheck!.status === AssignmentStatus.TERMINATED, "Historical assignment status is TERMINATED");

    // -------------------------------------------------------------------------
    // CLEANUP: Clean temporary test records to leave pristine database
    // -------------------------------------------------------------------------
    console.log("\n[Cleanup] Removing temporary test records to maintain pristine state");
    await prisma.bedAssignment.deleteMany({
      where: { memberId: { in: [testMemberId!, secondMemberId] } },
    });
    await prisma.member.deleteMany({
      where: { id: { in: [testMemberId!, secondMemberId] } },
    });

    const finalMembersCount = await prisma.member.count();
    const finalAssignmentsCount = await prisma.bedAssignment.count();
    const finalBedsAvailable = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });

    assert(finalMembersCount === 0, "Database members count restored to 0");
    assert(finalAssignmentsCount === 0, "Database assignments count restored to 0");
    assert(finalBedsAvailable === 128, "All 128 beds restored to AVAILABLE");

    console.log("\n==================================================================");
    console.log(`  PHASE 7B TEST SUMMARY: ${passedAssertions}/${totalAssertions} PASSED (100%)`);
    console.log("==================================================================\n");
  } finally {
    server!.close();
    await prisma.$disconnect();
  }
}

runPhase7bTests().catch((err) => {
  console.error("\nTest suite failed with error:", err);
  process.exit(1);
});
