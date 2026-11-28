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

async function runPhase7cTests() {
  console.log("\n==================================================================");
  console.log("  StayNest – Phase 7C: Member Management UI & Integration Tests");
  console.log("==================================================================\n");

  const app = createApp();
  let server: http.Server;
  const port = 5125;

  await new Promise<void>((resolve) => {
    server = app.listen(port, () => {
      console.log(`Test server running on port ${port}\n`);
      resolve();
    });
  });

  let authCookies: string[] = [];
  const createdMemberIds: number[] = [];
  let testMember1Id: number | null = null;
  let testMember2Id: number | null = null;
  let testAssignmentId: number | null = null;
  const targetBedId = 1; // 101-A

  try {
    // -------------------------------------------------------------------------
    // TEST SUITE 1: Frontend Files & Component Hierarchy Verification
    // -------------------------------------------------------------------------
    console.log("[Suite 1] Frontend Member Components & File Verification");

    const frontendDir = path.resolve(process.cwd(), "frontend");
    const componentsDir = path.join(frontendDir, "src", "components", "members");
    const pagesDir = path.join(frontendDir, "src", "pages");
    const servicesDir = path.join(frontendDir, "src", "services");
    const typesDir = path.join(frontendDir, "src", "types");

    assert(fs.existsSync(path.join(componentsDir, "MemberTable.tsx")), "MemberTable.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "MemberSearch.tsx")), "MemberSearch.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "MemberFilters.tsx")), "MemberFilters.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "MemberForm.tsx")), "MemberForm.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "MemberStatusBadge.tsx")), "MemberStatusBadge.tsx exists");
    assert(fs.existsSync(path.join(componentsDir, "MemberStatusDialog.tsx")), "MemberStatusDialog.tsx exists");

    assert(fs.existsSync(path.join(pagesDir, "MembersPage.tsx")), "MembersPage.tsx exists");
    assert(fs.existsSync(path.join(pagesDir, "RegisterMemberPage.tsx")), "RegisterMemberPage.tsx exists");
    assert(fs.existsSync(path.join(pagesDir, "MemberProfilePage.tsx")), "MemberProfilePage.tsx exists");
    assert(fs.existsSync(path.join(pagesDir, "EditMemberPage.tsx")), "EditMemberPage.tsx exists");

    assert(fs.existsSync(path.join(servicesDir, "member.service.ts")), "member.service.ts exists");
    assert(fs.existsSync(path.join(typesDir, "member.types.ts")), "member.types.ts exists");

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
    const unauthRes = await request(port, "GET", "/api/members");
    assert(unauthRes.status === 401, "GET /api/members rejects unauthenticated request with 401");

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
    // TEST SUITE 4: Member Registration & Validation (POST /api/members)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 4] Member Registration & Input Validation");

    // 4.1 Missing required field validation
    const missingNameRes = await request(
      port,
      "POST",
      "/api/members",
      { phone: "9876543201", emergencyContactName: "Test", emergencyContactRelation: "Father", emergencyContactPhone: "9876543202", idProofNumber: "1234" },
      authCookies
    );
    assert(missingNameRes.status === 400, "Registration with missing full name rejected with 400");

    // 4.2 Invalid phone format
    const invalidPhoneRes = await request(
      port,
      "POST",
      "/api/members",
      { fullName: "Test Member", phone: "12345", idProofNumber: "1234", emergencyContactName: "Test", emergencyContactRelation: "Father", emergencyContactPhone: "9876543202" },
      authCookies
    );
    assert(invalidPhoneRes.status === 400, "Registration with invalid phone rejected with 400");

    // 4.3 Invalid email format
    const invalidEmailRes = await request(
      port,
      "POST",
      "/api/members",
      { fullName: "Test Member", phone: "9876543201", email: "not-an-email", idProofNumber: "1234", emergencyContactName: "Test", emergencyContactRelation: "Father", emergencyContactPhone: "9876543202" },
      authCookies
    );
    assert(invalidEmailRes.status === 400, "Registration with invalid email rejected with 400");

    // 4.4 Valid registration of Member 1
    const regMember1 = await request(
      port,
      "POST",
      "/api/members",
      {
        fullName: "Vikram Malhotra",
        phone: "9876543201",
        email: "vikram.malhotra@example.com",
        idProofType: "Aadhaar",
        idProofNumber: "889900112233",
        emergencyContactName: "Rajesh Malhotra",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "9876543202",
      },
      authCookies
    );
    assert(regMember1.status === 201, "Member 1 registered successfully (201 Created)");
    testMember1Id = regMember1.body.data.member.id;
    createdMemberIds.push(testMember1Id!);

    assert(regMember1.body.data.member.fullName === "Vikram Malhotra", "Member 1 full name matches");
    assert(regMember1.body.data.member.status === "ACTIVE", "Newly registered member status is ACTIVE");
    assert(regMember1.body.data.member.currentAssignment === null, "Newly registered member has NO automatic bed assignment");
    assert(regMember1.body.data.member.idProofNumberMasked === "XXXXXXXX2233", "ID proof is masked (XXXXXXXX2233)");

    // 4.5 Duplicate phone rejection
    const dupPhoneRes = await request(
      port,
      "POST",
      "/api/members",
      {
        fullName: "Another Person",
        phone: "9876543201", // duplicate
        idProofNumber: "445566778899",
        emergencyContactName: "Emergency Name",
        emergencyContactRelation: "Mother",
        emergencyContactPhone: "9876543203",
      },
      authCookies
    );
    assert(dupPhoneRes.status === 409, "Duplicate phone registration rejected with 409 Conflict");
    assert(dupPhoneRes.body.code === "DUPLICATE_PHONE", "Error code is DUPLICATE_PHONE");

    // 4.6 Register Member 2 (for search & filtering tests)
    const regMember2 = await request(
      port,
      "POST",
      "/api/members",
      {
        fullName: "Pooja Hegde",
        phone: "9876543204",
        email: "pooja.hegde@example.com",
        idProofType: "PAN",
        idProofNumber: "ABCDE5678G",
        emergencyContactName: "Manish Hegde",
        emergencyContactRelation: "Brother",
        emergencyContactPhone: "9876543205",
      },
      authCookies
    );
    assert(regMember2.status === 201, "Member 2 registered successfully (201 Created)");
    testMember2Id = regMember2.body.data.member.id;
    createdMemberIds.push(testMember2Id!);

    // -------------------------------------------------------------------------
    // TEST SUITE 5: Member Directory, Search, Filters & Pagination
    // -------------------------------------------------------------------------
    console.log("\n[Suite 5] Member Directory, Search, Filtering & Pagination");

    // 5.1 Listing all members
    const listAllRes = await request(port, "GET", "/api/members", undefined, authCookies);
    assert(listAllRes.status === 200, "GET /api/members returns 200 OK");
    assert(listAllRes.body.data.total >= 2, "Directory reports at least 2 members");
    assert(Array.isArray(listAllRes.body.data.members), "Returns members array");

    // 5.2 Pagination
    const page1Res = await request(port, "GET", "/api/members?page=1&limit=1", undefined, authCookies);
    assert(page1Res.status === 200, "Pagination page 1 returns 200 OK");
    assert(page1Res.body.data.members.length === 1, "Page 1 returns exactly 1 item");
    assert(page1Res.body.data.page === 1, "Page metadata is 1");

    // 5.3 Name search
    const searchNameRes = await request(port, "GET", "/api/members?search=Vikram", undefined, authCookies);
    assert(searchNameRes.status === 200, "Search by name returns 200 OK");
    assert(searchNameRes.body.data.members.some((m: any) => m.fullName.includes("Vikram")), "Search finds Vikram");

    // 5.4 Phone search
    const searchPhoneRes = await request(port, "GET", "/api/members?search=9876543204", undefined, authCookies);
    assert(searchPhoneRes.status === 200, "Search by phone returns 200 OK");
    assert(searchPhoneRes.body.data.members.some((m: any) => m.fullName === "Pooja Hegde"), "Search finds Pooja Hegde");

    // 5.5 Status filter: ACTIVE
    const activeFilterRes = await request(port, "GET", "/api/members?status=ACTIVE", undefined, authCookies);
    assert(activeFilterRes.status === 200, "Filter by status=ACTIVE returns 200 OK");
    assert(activeFilterRes.body.data.members.every((m: any) => m.status === "ACTIVE"), "All returned members are ACTIVE");

    // -------------------------------------------------------------------------
    // TEST SUITE 6: Member Profile, Occupancy & Historical Integration
    // -------------------------------------------------------------------------
    console.log("\n[Suite 6] Member Profile, Bed Allocation & Historical Records");

    // 6.1 Profile before bed allocation
    const profileBeforeRes = await request(port, "GET", `/api/members/${testMember1Id}`, undefined, authCookies);
    assert(profileBeforeRes.status === 200, "GET /api/members/:id returns 200 OK");
    const profile1 = profileBeforeRes.body.data.member;
    assert(profile1.currentAssignment === null, "Profile reflects null currentAssignment before bed allocation");
    assert(profile1.assignmentHistory.length === 0, "Initial assignment history is empty");

    // 6.2 Allocate Bed 101-A to Vikram Malhotra
    const assignRes = await request(
      port,
      "POST",
      "/api/assignments",
      {
        memberId: testMember1Id,
        bedId: targetBedId,
        startDate: "2026-11-25",
        agreedMonthlyRent: 7500,
        securityDeposit: 15000,
        rentDueDay: 5,
        notes: "Allocated during Phase 7C testing",
      },
      authCookies
    );
    assert(assignRes.status === 201, "Allocated Bed 101-A to Vikram Malhotra (201 Created)");
    testAssignmentId = assignRes.body.data.assignment.id;

    // 6.3 Profile after allocation
    const profileAfterRes = await request(port, "GET", `/api/members/${testMember1Id}`, undefined, authCookies);
    const profileAssigned = profileAfterRes.body.data.member;
    assert(profileAssigned.currentAssignment !== null, "Profile now has an active currentAssignment");
    assert(profileAssigned.currentAssignment.roomNumber === "101", "Assigned room is 101");
    assert(profileAssigned.currentAssignment.bedCode === "101-A", "Assigned bed is 101-A");
    assert(profileAssigned.currentAssignment.agreedMonthlyRent === 7500, "Agreed rent is ₹7,500");
    assert(profileAssigned.currentAssignment.status === "ACTIVE", "Assignment status is ACTIVE");

    // 6.4 Move-Out Vikram Malhotra
    const moveOutRes = await request(
      port,
      "POST",
      `/api/assignments/${testAssignmentId}/move-out`,
      {
        moveOutDate: "2026-11-25",
        notes: "Move out processed during Phase 7C verification",
      },
      authCookies
    );
    assert(moveOutRes.status === 200, "Processed move-out for Vikram Malhotra (200 OK)");

    // 6.5 Profile after move-out: Current assignment is null, but historical assignment is preserved!
    const profileMovedOutRes = await request(port, "GET", `/api/members/${testMember1Id}`, undefined, authCookies);
    const profileMovedOut = profileMovedOutRes.body.data.member;
    assert(profileMovedOut.currentAssignment === null, "Current assignment is null after move-out");
    assert(profileMovedOut.assignmentHistory.length === 1, "Assignment history contains exactly 1 historical record");
    assert(profileMovedOut.assignmentHistory[0].roomNumber === "101", "Historical record points to Room 101");
    assert(profileMovedOut.assignmentHistory[0].bedCode === "101-A", "Historical record points to Bed 101-A");
    assert(profileMovedOut.assignmentHistory[0].status === "TERMINATED", "Historical assignment status is TERMINATED");
    assert(profileMovedOut.assignmentHistory[0].endDate === "2026-11-25", "Historical assignment records move-out date");

    // -------------------------------------------------------------------------
    // TEST SUITE 7: Member Profile Editing (PATCH /api/members/:id)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 7] Member Editing & Updates (PATCH /api/members/:id)");

    const updateRes = await request(
      port,
      "PATCH",
      `/api/members/${testMember1Id}`,
      {
        fullName: "Vikram R. Malhotra",
        email: "vikram.r.malhotra@example.com",
        emergencyContactName: "Rajesh S. Malhotra",
      },
      authCookies
    );
    assert(updateRes.status === 200, "PATCH /api/members/:id succeeds with 200 OK");
    assert(updateRes.body.data.member.fullName === "Vikram R. Malhotra", "Updated full name reflected");
    assert(updateRes.body.data.member.email === "vikram.r.malhotra@example.com", "Updated email reflected");
    assert(updateRes.body.data.member.emergencyContactName === "Rajesh S. Malhotra", "Updated emergency contact reflected");

    // Updating to an existing phone of another member is rejected with 409
    const conflictUpdateRes = await request(
      port,
      "PATCH",
      `/api/members/${testMember1Id}`,
      {
        phone: "9876543204", // Member 2's phone
      },
      authCookies
    );
    assert(conflictUpdateRes.status === 409, "Update to duplicate phone rejected with 409 Conflict");
    assert(conflictUpdateRes.body.code === "DUPLICATE_PHONE", "Error code is DUPLICATE_PHONE");

    // -------------------------------------------------------------------------
    // TEST SUITE 8: Member Status Transitions & Safety Restrictions
    // -------------------------------------------------------------------------
    console.log("\n[Suite 8] Member Status Transitions & Bed Assignment Restrictions");

    // 8.1 Deactivate an unassigned member (Vikram is unassigned now)
    const deactRes = await request(
      port,
      "PATCH",
      `/api/members/${testMember1Id}/status`,
      { status: "INACTIVE" },
      authCookies
    );
    assert(deactRes.status === 200, "Deactivating unassigned member succeeds with 200 OK");
    assert(deactRes.body.data.member.status === "INACTIVE", "Member status is now INACTIVE");

    // 8.2 Reactivate member
    const reactRes = await request(
      port,
      "PATCH",
      `/api/members/${testMember1Id}/status`,
      { status: "ACTIVE" },
      authCookies
    );
    assert(reactRes.status === 200, "Reactivating member succeeds with 200 OK");
    assert(reactRes.body.data.member.status === "ACTIVE", "Member status is restored to ACTIVE");

    // 8.3 Allocate Bed 101-A to Pooja Hegde
    const poojaAssignRes = await request(
      port,
      "POST",
      "/api/assignments",
      {
        memberId: testMember2Id,
        bedId: targetBedId,
        startDate: "2026-11-25",
        agreedMonthlyRent: 7500,
      },
      authCookies
    );
    assert(poojaAssignRes.status === 201, "Allocated Bed 101-A to Pooja Hegde (201 Created)");
    const poojaAssignmentId = poojaAssignRes.body.data.assignment.id;

    // 8.4 Attempt to deactivate member with ACTIVE bed assignment -> REJECTED WITH 400
    const blockedDeactRes = await request(
      port,
      "PATCH",
      `/api/members/${testMember2Id}/status`,
      { status: "INACTIVE" },
      authCookies
    );
    assert(blockedDeactRes.status === 400, "Attempt to deactivate member with active bed assignment rejected with 400");
    assert(blockedDeactRes.body.code === "ACTIVE_ASSIGNMENT_EXISTS", "Error code is ACTIVE_ASSIGNMENT_EXISTS");

    // Free Bed 101-A
    await request(
      port,
      "POST",
      `/api/assignments/${poojaAssignmentId}/move-out`,
      { moveOutDate: "2026-11-25" },
      authCookies
    );

    // -------------------------------------------------------------------------
    // CLEANUP: Clean temporary test records to leave pristine database
    // -------------------------------------------------------------------------
    console.log("\n[Cleanup] Removing temporary test records to restore pristine state");
    await prisma.bedAssignment.deleteMany({
      where: { memberId: { in: createdMemberIds } },
    });
    await prisma.member.deleteMany({
      where: { id: { in: createdMemberIds } },
    });

    const finalMembersCount = await prisma.member.count();
    const finalAssignmentsCount = await prisma.bedAssignment.count();
    const finalBedsAvailable = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });

    assert(finalMembersCount === 0, "Database members count restored to 0");
    assert(finalAssignmentsCount === 0, "Database assignments count restored to 0");
    assert(finalBedsAvailable === 128, "All 128 beds restored to AVAILABLE");

    console.log("\n==================================================================");
    console.log(`  PHASE 7C TEST SUMMARY: ${passedAssertions}/${totalAssertions} PASSED (100%)`);
    console.log("==================================================================\n");
  } finally {
    server!.close();
    await prisma.$disconnect();
  }
}

runPhase7cTests().catch((err) => {
  console.error("\nTest suite failed with error:", err);
  process.exit(1);
});
