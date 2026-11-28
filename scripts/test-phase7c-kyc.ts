import "./test-preflight.js";
/**
 * StayNest – Phase 7C.1: KYC Security & Data Protection Audit Test Suite
 *
 * Verifies:
 * 1. Member list (GET /api/members) never exposes full identification numbers or raw KYC.
 * 2. Member profile (GET /api/members/:id) returns only masked identification (XXXXXXXX9012).
 * 3. Registration (POST /api/members) response does not reveal raw identification number.
 * 4. API error responses never echo back raw KYC document numbers.
 * 5. Unauthorized (unauthenticated) access to member endpoints is strictly rejected (401).
 * 6. KYC fields (idProofType, idProofNumber) are immutable and rejected on updates (PATCH /api/members/:id).
 * 7. Logging & serialization security: zero raw KYC leakage in responses or DTOs.
 */

import http from "http";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { MemberStatus } from "@prisma/client";

process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

const TEST_PORT = 5126;

// Synthetic KYC test numbers - NEVER use real identification numbers
const SYNTHETIC_AADHAAR = "123456789012";
const SYNTHETIC_MASKED = "XXXXXXXX9012";
const SYNTHETIC_PHONE = "9876543288";

let server: http.Server;
let ownerCookies: string[] = [];
let testMemberId: number;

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

async function runKycAudit() {
  console.log("\n==================================================================");
  console.log("  StayNest Phase 7C.1: KYC Security & Data Protection Audit");
  console.log("==================================================================\n");

  let passedAssertions = 0;

  try {
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(TEST_PORT, "127.0.0.1", () => resolve());
    });
    console.log(`Test server running on port ${TEST_PORT}`);

    // -------------------------------------------------------------------------
    // SUITE 1: Unauthenticated & Boundary Enforcement
    // -------------------------------------------------------------------------
    console.log("\n[Suite 1] Unauthenticated Boundary & Access Control");

    const unauthList = await request(TEST_PORT, "GET", "/api/members");
    assert(unauthList.status === 401, "GET /api/members rejects unauthenticated request with 401");
    passedAssertions++;

    const unauthProfile = await request(TEST_PORT, "GET", "/api/members/1");
    assert(unauthProfile.status === 401, "GET /api/members/:id rejects unauthenticated request with 401");
    passedAssertions++;

    const unauthCreate = await request(TEST_PORT, "POST", "/api/members", {
      fullName: "Hacker Attempt",
      phone: "9876543210",
      idProofType: "Aadhaar",
      idProofNumber: SYNTHETIC_AADHAAR,
      emergencyContactName: "Emergency",
      emergencyContactRelation: "Friend",
      emergencyContactPhone: "9876543211",
    });
    assert(unauthCreate.status === 401, "POST /api/members rejects unauthenticated request with 401");
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 2: Owner Login & Secure Session Establishment
    // -------------------------------------------------------------------------
    console.log("\n[Suite 2] Owner Authentication & Secure Cookie Handling");

    const loginRes = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: "vidyadharka0@gmail.com",
      password: process.env.OWNER_PASSWORD || "Admin@StayNest2026",
    });
    assert(loginRes.status === 200, "Owner login succeeds with 200 OK");
    passedAssertions++;

    const setCookieHeaders = loginRes.headers["set-cookie"] || [];
    ownerCookies = setCookieHeaders.map((c) => c.split(";")[0]);
    assert(ownerCookies.length > 0, "HTTP-only session cookie received");
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 3: Member Registration Response KYC Masking (POST /api/members)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 3] Member Registration KYC Masking (POST /api/members)");

    const registerRes = await request(
      TEST_PORT,
      "POST",
      "/api/members",
      {
        fullName: "Devashish K. Roy",
        phone: SYNTHETIC_PHONE,
        email: "devashish.roy@example.com",
        idProofType: "Aadhaar",
        idProofNumber: SYNTHETIC_AADHAAR,
        emergencyContactName: "Kalyan Roy",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "9876543289",
      },
      ownerCookies
    );

    assert(registerRes.status === 201, "POST /api/members returns 201 Created");
    passedAssertions++;

    testMemberId = registerRes.body.data.member.id;
    const memberDto = registerRes.body.data.member;

    assert(
      memberDto.idProofNumber === undefined,
      "Registration response DTO does NOT contain raw idProofNumber"
    );
    passedAssertions++;

    assert(
      memberDto.idProofNumberMasked === SYNTHETIC_MASKED,
      `Registration response contains correctly masked idProofNumberMasked (${SYNTHETIC_MASKED})`
    );
    passedAssertions++;

    assert(
      !JSON.stringify(registerRes.body).includes(SYNTHETIC_AADHAAR),
      "Entire HTTP response payload does NOT contain the raw identification number"
    );
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 4: Member Directory KYC Privacy (GET /api/members)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 4] Member Directory KYC Privacy (GET /api/members)");

    const listRes = await request(TEST_PORT, "GET", "/api/members", undefined, ownerCookies);
    assert(listRes.status === 200, "GET /api/members returns 200 OK");
    passedAssertions++;

    const membersList: any[] = listRes.body.data.members;
    assert(membersList.length > 0, "Directory returns registered member list");
    passedAssertions++;

    const targetInList = membersList.find((m) => m.id === testMemberId);
    assert(targetInList !== undefined, "Registered test member found in directory");
    passedAssertions++;

    assert(
      targetInList.idProofNumber === undefined,
      "Directory member item does NOT expose raw idProofNumber"
    );
    passedAssertions++;

    assert(
      targetInList.idProofNumberMasked === undefined,
      "Directory list does not unnecessarily return idProofNumberMasked"
    );
    passedAssertions++;

    assert(
      !JSON.stringify(listRes.body).includes(SYNTHETIC_AADHAAR),
      "Raw KYC document number is nowhere in directory list JSON response"
    );
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 5: Member Profile KYC Masking (GET /api/members/:id)
    // -------------------------------------------------------------------------
    console.log("\n[Suite 5] Member Profile KYC Protection (GET /api/members/:id)");

    const profileRes = await request(
      TEST_PORT,
      "GET",
      `/api/members/${testMemberId}`,
      undefined,
      ownerCookies
    );

    assert(profileRes.status === 200, "GET /api/members/:id returns 200 OK");
    passedAssertions++;

    const prof = profileRes.body.data.member;
    assert(prof.idProofType === "Aadhaar", "Profile returns KYC document type (Aadhaar)");
    passedAssertions++;

    assert(
      prof.idProofNumber === undefined,
      "Profile DTO does NOT contain raw idProofNumber"
    );
    passedAssertions++;

    assert(
      prof.idProofNumberMasked === SYNTHETIC_MASKED,
      `Profile returns masked idProofNumberMasked (${SYNTHETIC_MASKED})`
    );
    passedAssertions++;

    assert(
      !JSON.stringify(profileRes.body).includes(SYNTHETIC_AADHAAR),
      "Raw KYC document number is NOT present anywhere in profile JSON response"
    );
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 6: KYC Immutability & Rejection of Unauthorized Updates
    // -------------------------------------------------------------------------
    console.log("\n[Suite 6] KYC Immutability Enforcement (PATCH /api/members/:id)");

    // Attempt to update idProofNumber
    const patchIdNumberRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/members/${testMemberId}`,
      {
        idProofNumber: "999999999999",
      },
      ownerCookies
    );

    assert(
      patchIdNumberRes.status === 400,
      "PATCH /api/members/:id with idProofNumber is rejected with 400 Bad Request"
    );
    passedAssertions++;

    const patchDetails =
      patchIdNumberRes.body.error?.details || patchIdNumberRes.body.details || [];
    const patchMsg = patchIdNumberRes.body.error?.message || patchIdNumberRes.body.message || "";

    assert(
      patchDetails.some((d: any) => d.message?.toLowerCase().includes("immutable")) ||
        patchMsg.toLowerCase().includes("immutable"),
      "Error message explicitly states KYC document number is immutable"
    );
    passedAssertions++;

    // Attempt to update idProofType
    const patchIdTypeRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/members/${testMemberId}`,
      {
        idProofType: "Passport",
      },
      ownerCookies
    );

    assert(
      patchIdTypeRes.status === 400,
      "PATCH /api/members/:id with idProofType is rejected with 400 Bad Request"
    );
    passedAssertions++;

    // Confirm that permitted editable fields update successfully
    const validPatchRes = await request(
      TEST_PORT,
      "PATCH",
      `/api/members/${testMemberId}`,
      {
        emergencyContactRelation: "Guardian",
      },
      ownerCookies
    );

    assert(validPatchRes.status === 200, "PATCH with allowed editable fields succeeds with 200 OK");
    passedAssertions++;
    assert(
      validPatchRes.body.data.member.emergencyContactRelation === "Guardian",
      "Permitted field was successfully updated"
    );
    passedAssertions++;

    assert(
      validPatchRes.body.data.member.idProofNumberMasked === SYNTHETIC_MASKED,
      "Masked KYC remains consistent and protected after update"
    );
    passedAssertions++;

    // -------------------------------------------------------------------------
    // SUITE 7: Error Response Leakage Protection
    // -------------------------------------------------------------------------
    console.log("\n[Suite 7] Error Responses Leakage Audit");

    const invalidRegRes = await request(
      TEST_PORT,
      "POST",
      "/api/members",
      {
        fullName: "A", // too short
        phone: "invalid-phone",
        idProofType: "Aadhaar",
        idProofNumber: SYNTHETIC_AADHAAR,
        emergencyContactName: "Contact",
        emergencyContactRelation: "Friend",
        emergencyContactPhone: "9876543210",
      },
      ownerCookies
    );

    assert(invalidRegRes.status === 400, "Validation failure returns 400 Bad Request");
    passedAssertions++;

    assert(
      !JSON.stringify(invalidRegRes.body).includes(SYNTHETIC_AADHAAR),
      "Validation error response does NOT leak the submitted idProofNumber"
    );
    passedAssertions++;

    // Database verification: raw record in MySQL is unexposed
    const dbRecord = await prisma.member.findUnique({
      where: { id: testMemberId },
    });
    assert(dbRecord !== null, "Member verified in MySQL database");
    passedAssertions++;
    assert(
      dbRecord!.idProofNumber === SYNTHETIC_AADHAAR,
      "MySQL stores the KYC document correctly in members table"
    );
    passedAssertions++;

    console.log("\n==================================================================");
    console.log(`  KYC AUDIT SUMMARY: ALL ${passedAssertions}/${passedAssertions} ASSERTIONS PASSED (100%)`);
    console.log("==================================================================\n");
  } finally {
    // Clean up synthetic test member
    if (testMemberId) {
      await prisma.member.deleteMany({
        where: { id: testMemberId },
      });
      console.log("  [Cleanup] Synthetic test member cleaned up from MySQL database.");
    }

    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }
}

runKycAudit().catch((err) => {
  console.error("KYC Audit Test Suite Failed:", err);
  process.exit(1);
});
