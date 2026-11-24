import http from "http";
import bcrypt from "bcryptjs";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { UserRole } from "@prisma/client";

// Set test environment flag for rate limiter
process.env.NODE_ENV = "test";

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
  cookies?: string[]
): Promise<HttpResponse> {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : undefined;
    const headers: http.OutgoingHttpHeaders = {
      "Content-Type": "application/json",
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
  console.log("🧪 Starting StayNest Phase 3 Authentication Test Suite...\n");

  const TEST_PORT = 5055;
  const app = createApp();
  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(TEST_PORT, "127.0.0.1", () => {
      resolve();
    });
  });

  const testEmail = "vidyadharka0@gmail.com";
  const initialPassword = "TestPassword@2026";
  const updatedPassword = "NewTestPassword@2026";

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
    // 0. Ensure Owner Exists & Set Known Test Password
    const owner = await prisma.user.findFirst({ where: { role: UserRole.OWNER } });
    if (!owner) {
      throw new Error("No owner found in database. Seed data must be present.");
    }

    const salt = await bcrypt.genSalt(10);
    const initialHash = await bcrypt.hash(initialPassword, salt);
    await prisma.user.update({
      where: { id: owner.id },
      data: { passwordHash: initialHash, isActive: true },
    });

    console.log(`👤 Testing with owner: ${owner.email}\n`);

    // TEST 1: Missing input validation
    console.log("📋 Test 1: Missing / Invalid Input Validation");
    const res1 = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: "invalid-email-format",
    });
    assert(
      res1.status === 400 && res1.body.success === false,
      "POST /api/auth/login rejects invalid email and missing password with 400",
      JSON.stringify(res1.body)
    );

    // TEST 2: Incorrect password rejection (generic message)
    console.log("\n📋 Test 2: Incorrect Password Rejection");
    const res2 = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: "WrongPassword@123",
    });
    assert(
      res2.status === 401 &&
        res2.body.success === false &&
        res2.body.message === "Invalid email or password.",
      "POST /api/auth/login rejects wrong password with 401 and generic message",
      JSON.stringify(res2.body)
    );

    // TEST 3: Inactive account rejection
    console.log("\n📋 Test 3: Inactive Account Rejection");
    await prisma.user.update({
      where: { id: owner.id },
      data: { isActive: false },
    });
    const res3 = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: initialPassword,
    });
    assert(
      res3.status === 403 &&
        res3.body.success === false &&
        res3.body.message.includes("inactive"),
      "POST /api/auth/login rejects inactive account with 403 Forbidden",
      JSON.stringify(res3.body)
    );
    // Restore active status
    await prisma.user.update({
      where: { id: owner.id },
      data: { isActive: true },
    });

    // TEST 4: Successful owner login & Cookie verification
    console.log("\n📋 Test 4: Successful Owner Login & HTTP-Only Cookie");
    const res4 = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: initialPassword,
    });
    const authCookie = res4.cookies.find((c) => c.startsWith("staynest_token="));
    const hasHttpOnly = !!authCookie?.toLowerCase().includes("httponly");
    const hasSameSite = !!authCookie?.toLowerCase().includes("samesite");
    const noPasswordHash = res4.body.data?.user?.passwordHash === undefined;

    assert(
      res4.status === 200 && res4.body.success === true,
      "POST /api/auth/login succeeds with status 200",
      JSON.stringify(res4.body)
    );
    assert(
      !!authCookie && hasHttpOnly && hasSameSite,
      "Sets secure HTTP-only SameSite cookie (staynest_token)",
      authCookie
    );
    assert(
      noPasswordHash && res4.body.data?.user?.email === testEmail,
      "User profile returned without passwordHash field"
    );

    const sessionCookies = res4.cookies;

    // TEST 5: Access protected route WITHOUT authentication
    console.log("\n📋 Test 5: Protected Route Access Without Auth");
    const res5 = await request(TEST_PORT, "GET", "/api/auth/me");
    assert(
      res5.status === 401 && res5.body.success === false,
      "GET /api/auth/me returns 401 Unauthorized when unauthenticated",
      JSON.stringify(res5.body)
    );

    // TEST 6: Access protected route WITH valid authentication cookie
    console.log("\n📋 Test 6: Protected Route Access With Valid Session");
    const res6 = await request(TEST_PORT, "GET", "/api/auth/me", undefined, sessionCookies);
    assert(
      res6.status === 200 &&
        res6.body.success === true &&
        res6.body.data?.user?.email === testEmail &&
        res6.body.data?.user?.passwordHash === undefined,
      "GET /api/auth/me returns 200 with owner profile (no passwordHash)",
      JSON.stringify(res6.body)
    );

    // TEST 7: Auth Status Endpoint With Session
    console.log("\n📋 Test 7: Auth Status Endpoint With Active Session");
    const res7 = await request(TEST_PORT, "GET", "/api/auth/status", undefined, sessionCookies);
    assert(
      res7.status === 200 && res7.body.data?.isAuthenticated === true && res7.body.data?.user?.email === testEmail,
      "GET /api/auth/status returns isAuthenticated: true and user profile",
      JSON.stringify(res7.body)
    );

    // TEST 8: Password Change Flow
    console.log("\n📋 Test 8: Password Change Flow");
    // 8a: Wrong current password
    const res8a = await request(
      TEST_PORT,
      "POST",
      "/api/auth/change-password",
      {
        currentPassword: "IncorrectCurrentPassword",
        newPassword: updatedPassword,
      },
      sessionCookies
    );
    assert(
      res8a.status === 400 && res8a.body.success === false,
      "POST /api/auth/change-password rejects incorrect current password with 400",
      JSON.stringify(res8a.body)
    );

    // 8b: Valid password change
    const res8b = await request(
      TEST_PORT,
      "POST",
      "/api/auth/change-password",
      {
        currentPassword: initialPassword,
        newPassword: updatedPassword,
      },
      sessionCookies
    );
    assert(
      res8b.status === 200 && res8b.body.success === true,
      "POST /api/auth/change-password successfully updates password with 200",
      JSON.stringify(res8b.body)
    );

    // TEST 9: Login Verification After Password Change
    console.log("\n📋 Test 9: Login Verification After Password Change");
    // Old password fails
    const res9a = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: initialPassword,
    });
    assert(
      res9a.status === 401,
      "Old password is now rejected with 401"
    );

    // New password succeeds
    const res9b = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: updatedPassword,
    });
    assert(
      res9b.status === 200 && res9b.body.success === true,
      "New password logs in successfully with 200",
      JSON.stringify(res9b.body)
    );

    const newSessionCookies = res9b.cookies;

    // TEST 10: Logout & Session Invalidation
    console.log("\n📋 Test 10: Logout & Session Clearance");
    const res10 = await request(
      TEST_PORT,
      "POST",
      "/api/auth/logout",
      undefined,
      newSessionCookies
    );
    const clearedCookie = res10.cookies.find((c) => c.startsWith("staynest_token="));
    const isCleared = !!(clearedCookie?.includes("staynest_token=;") || clearedCookie?.includes("Max-Age=0") || clearedCookie?.includes("expires="));

    assert(
      res10.status === 200 && res10.body.success === true && isCleared,
      "POST /api/auth/logout clears staynest_token cookie",
      clearedCookie
    );

    // TEST 11: Auth Status Endpoint After Logout
    console.log("\n📋 Test 11: Auth Status Endpoint After Logout");
    const res11 = await request(TEST_PORT, "GET", "/api/auth/status");
    assert(
      res11.status === 200 && res11.body.data?.isAuthenticated === false,
      "GET /api/auth/status returns isAuthenticated: false without cookies",
      JSON.stringify(res11.body)
    );

    // Clean up: Reset owner password back to baseline
    const baselineSalt = await bcrypt.genSalt(10);
    const baselineHash = await bcrypt.hash("Admin@StayNest2026", baselineSalt);
    await prisma.user.update({
      where: { id: owner.id },
      data: { passwordHash: baselineHash, isActive: true },
    });

    console.log("\n=============================================");
    console.log(`📊 Test Summary: ${passedTests}/${totalTests} Tests Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log("=============================================\n");

    if (passedTests === totalTests) {
      console.log("🎉 ALL 11 AUTHENTICATION TESTS PASSED PERFECTLY!");
    } else {
      throw new Error(`Some authentication tests failed (${passedTests}/${totalTests})`);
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
