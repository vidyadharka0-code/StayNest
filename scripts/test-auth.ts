import "./test-preflight.js";
import http from "http";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { UserRole } from "@prisma/client";
import { env } from "../src/config/env.js";

// Initially disable rate limiting for functional tests so rate limiter quota is reserved for Test 11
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
  console.log("🔒 StayNest Phase 3.1: Authentication Security Audit Test Suite");
  console.log("================================================================\n");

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

    console.log(`👤 Testing with owner: ${owner.email} (ID: ${owner.id})\n`);

    // =========================================================================
    // TEST 1: Missing input validation
    // =========================================================================
    console.log("📋 Test 1: Missing / Invalid Input Validation");
    const res1 = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: "invalid-email-format",
    });
    assert(
      res1.status === 400 && res1.body.success === false,
      "POST /api/auth/login rejects invalid email and missing password with 400",
      JSON.stringify(res1.body)
    );

    // =========================================================================
    // TEST 2: Incorrect password rejection (generic message)
    // =========================================================================
    console.log("\n📋 Test 2: Incorrect Password Rejection");
    const res2 = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: "WrongPassword@123",
    });
    assert(
      res2.status === 401 &&
        res2.body.success === false &&
        res2.body.message === "Invalid email or password.",
      "POST /api/auth/login rejects wrong password with 401 and generic message (no enumeration)",
      JSON.stringify(res2.body)
    );

    // =========================================================================
    // TEST 3: Inactive account rejection
    // =========================================================================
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

    // =========================================================================
    // TEST 4: Successful owner login & Cookie verification
    // =========================================================================
    console.log("\n📋 Test 4: Successful Owner Login & HTTP-Only SameSite Cookie");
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
    // Extract raw JWT string from cookie
    const rawJwt = authCookie!.split(";")[0].replace("staynest_token=", "");

    // =========================================================================
    // TEST 5: Access protected route WITHOUT authentication
    // =========================================================================
    console.log("\n📋 Test 5: Protected Route Access Without Auth");
    const res5 = await request(TEST_PORT, "GET", "/api/auth/me");
    assert(
      res5.status === 401 && res5.body.success === false && res5.body.code === "AUTH_REQUIRED",
      "GET /api/auth/me returns 401 Unauthorized with code AUTH_REQUIRED when unauthenticated",
      JSON.stringify(res5.body)
    );

    // =========================================================================
    // TEST 6: Invalid / Malformed / Tampered JWT Rejection
    // =========================================================================
    console.log("\n📋 Test 6: Invalid / Malformed / Tampered JWT Rejection");
    // 6a: Completely bogus token
    const res6a = await request(
      TEST_PORT,
      "GET",
      "/api/auth/me",
      undefined,
      undefined,
      { Authorization: "Bearer this.is.not.a.valid.jwt" }
    );
    assert(
      res6a.status === 401 && res6a.body.code === "TOKEN_INVALID",
      "Rejects completely malformed JWT with 401 TOKEN_INVALID",
      JSON.stringify(res6a.body)
    );

    // 6b: Tampered JWT signature
    const tamperedJwt = rawJwt.slice(0, -6) + "abcdef";
    const res6b = await request(
      TEST_PORT,
      "GET",
      "/api/auth/me",
      undefined,
      undefined,
      { Authorization: `Bearer ${tamperedJwt}` }
    );
    assert(
      res6b.status === 401 && res6b.body.code === "TOKEN_INVALID",
      "Rejects tampered JWT signature with 401 TOKEN_INVALID",
      JSON.stringify(res6b.body)
    );

    // =========================================================================
    // TEST 7: Expired JWT Rejection
    // =========================================================================
    console.log("\n📋 Test 7: Expired JWT Rejection");
    const expiredToken = jwt.sign(
      {
        userId: owner.id,
        email: owner.email,
        role: owner.role,
        tokenVersion: 1,
      },
      env.JWT_SECRET,
      { algorithm: "HS256", expiresIn: "-10s" }
    );
    const res7 = await request(
      TEST_PORT,
      "GET",
      "/api/auth/me",
      undefined,
      undefined,
      { Authorization: `Bearer ${expiredToken}` }
    );
    assert(
      res7.status === 401 && res7.body.code === "TOKEN_EXPIRED",
      "Rejects expired JWT with 401 TOKEN_EXPIRED",
      JSON.stringify(res7.body)
    );

    // =========================================================================
    // TEST 8: Server-Side Session Invalidation on Logout
    // =========================================================================
    console.log("\n📋 Test 8: Server-Side Session Invalidation on Logout");
    // 8a: Verify the current session is valid before logout
    const res8Before = await request(TEST_PORT, "GET", "/api/auth/me", undefined, sessionCookies);
    assert(
      res8Before.status === 200 && res8Before.body.success === true,
      "Session is valid and accessible before logout",
      JSON.stringify(res8Before.body)
    );

    // 8b: Execute logout
    const res8Logout = await request(TEST_PORT, "POST", "/api/auth/logout", undefined, sessionCookies);
    const clearedCookie = res8Logout.cookies.find((c) => c.startsWith("staynest_token="));
    const isCleared = !!(
      clearedCookie?.includes("staynest_token=;") ||
      clearedCookie?.includes("Max-Age=0") ||
      clearedCookie?.includes("expires=")
    );
    assert(
      res8Logout.status === 200 && res8Logout.body.success === true && isCleared,
      "POST /api/auth/logout returns 200 and clears staynest_token cookie",
      clearedCookie
    );

    // 8c: Attempt to reuse the PREVIOUS token after logout (both via Cookie and Bearer header)
    const res8ReusedCookie = await request(TEST_PORT, "GET", "/api/auth/me", undefined, sessionCookies);
    assert(
      res8ReusedCookie.status === 401 && res8ReusedCookie.body.code === "SESSION_REVOKED",
      "Reused cookie after logout is REJECTED server-side with 401 SESSION_REVOKED",
      JSON.stringify(res8ReusedCookie.body)
    );

    const res8ReusedBearer = await request(
      TEST_PORT,
      "GET",
      "/api/auth/me",
      undefined,
      undefined,
      { Authorization: `Bearer ${rawJwt}` }
    );
    assert(
      res8ReusedBearer.status === 401 && res8ReusedBearer.body.code === "SESSION_REVOKED",
      "Reused Bearer token after logout is REJECTED server-side with 401 SESSION_REVOKED",
      JSON.stringify(res8ReusedBearer.body)
    );

    // =========================================================================
    // TEST 9: Password Change Flow & Multi-Session Invalidation
    // =========================================================================
    console.log("\n📋 Test 9: Password Change Flow & Multi-Session Invalidation");
    // 9a: Log in fresh to acquire Session A
    const res9Login = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: initialPassword,
    });
    const sessionACookies = res9Login.cookies;
    const tokenA = sessionACookies.find((c) => c.startsWith("staynest_token="))!.split(";")[0].replace("staynest_token=", "");

    // 9b: Reject incorrect current password
    const res9WrongCurr = await request(
      TEST_PORT,
      "POST",
      "/api/auth/change-password",
      {
        currentPassword: "IncorrectCurrentPassword",
        newPassword: updatedPassword,
      },
      sessionACookies
    );
    assert(
      res9WrongCurr.status === 400 && res9WrongCurr.body.success === false,
      "POST /api/auth/change-password rejects incorrect current password with 400",
      JSON.stringify(res9WrongCurr.body)
    );

    // 9c: Successfully change password with valid current password
    const res9Change = await request(
      TEST_PORT,
      "POST",
      "/api/auth/change-password",
      {
        currentPassword: initialPassword,
        newPassword: updatedPassword,
      },
      sessionACookies
    );
    assert(
      res9Change.status === 200 && res9Change.body.success === true,
      "POST /api/auth/change-password successfully updates password and returns 200",
      JSON.stringify(res9Change.body)
    );

    // 9d: Verify that old Session A token (issued BEFORE password change) is now INVALIDATED across devices
    const res9OldTokenReused = await request(
      TEST_PORT,
      "GET",
      "/api/auth/me",
      undefined,
      undefined,
      { Authorization: `Bearer ${tokenA}` }
    );
    assert(
      res9OldTokenReused.status === 401 && res9OldTokenReused.body.code === "SESSION_REVOKED",
      "Session token issued BEFORE password change is REJECTED with 401 SESSION_REVOKED",
      JSON.stringify(res9OldTokenReused.body)
    );

    // 9e: Old password fails on login
    const res9OldPass = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: initialPassword,
    });
    assert(
      res9OldPass.status === 401,
      "Old password is now rejected on login with 401"
    );

    // 9f: New password succeeds on login
    const res9NewPass = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: updatedPassword,
    });
    assert(
      res9NewPass.status === 200 && res9NewPass.body.success === true,
      "New password logs in successfully with 200",
      JSON.stringify(res9NewPass.body)
    );

    const activeSessionCookies = res9NewPass.cookies;

    // =========================================================================
    // TEST 10: CSRF Protection for State-Changing Requests
    // =========================================================================
    console.log("\n📋 Test 10: CSRF Protection for State-Changing Requests");
    // 10a: State-changing request with untrusted Origin header
    const res10UntrustedOrigin = await request(
      TEST_PORT,
      "POST",
      "/api/auth/login",
      { email: testEmail, password: updatedPassword },
      undefined,
      { Origin: "http://malicious-attacker-website.com" }
    );
    assert(
      res10UntrustedOrigin.status === 403 && res10UntrustedOrigin.body.code === "CSRF_UNTRUSTED_ORIGIN",
      "State-changing request with untrusted Origin is BLOCKED with 403 CSRF_UNTRUSTED_ORIGIN",
      JSON.stringify(res10UntrustedOrigin.body)
    );

    // 10b: State-changing request with untrusted Referer header
    const res10UntrustedReferer = await request(
      TEST_PORT,
      "POST",
      "/api/auth/login",
      { email: testEmail, password: updatedPassword },
      undefined,
      { Referer: "http://malicious-attacker-website.com/phish.html" }
    );
    assert(
      res10UntrustedReferer.status === 403 && res10UntrustedReferer.body.code === "CSRF_UNTRUSTED_REFERER",
      "State-changing request with untrusted Referer is BLOCKED with 403 CSRF_UNTRUSTED_REFERER",
      JSON.stringify(res10UntrustedReferer.body)
    );

    // 10c: State-changing request with trusted local origin
    const res10TrustedOrigin = await request(
      TEST_PORT,
      "POST",
      "/api/auth/login",
      { email: testEmail, password: updatedPassword },
      undefined,
      { Origin: `http://127.0.0.1:${TEST_PORT}` }
    );
    assert(
      res10TrustedOrigin.status === 200 && res10TrustedOrigin.body.success === true,
      "State-changing request with trusted Origin is PERMITTED (200 OK)",
      JSON.stringify(res10TrustedOrigin.body)
    );

    // =========================================================================
    // TEST 11: Rate Limiting: Failed Attempts Count, Successful Do Not
    // =========================================================================
    console.log("\n📋 Test 11: Rate Limiting (Brute-Force Protection)");
    // Enable rate limiter specifically for this test
    process.env.DISABLE_RATE_LIMIT = "false";

    // 11a: Successful login should NOT consume failed-attempt quota
    const res11Success = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: updatedPassword,
    });
    assert(
      res11Success.status === 200 && res11Success.body.success === true,
      "Successful login succeeds and does NOT decrement failed-attempt quota",
      JSON.stringify(res11Success.body)
    );

    // 11b: 5 consecutive failed login attempts
    let allFailedAsExpected = true;
    for (let i = 1; i <= 5; i++) {
      const failRes = await request(TEST_PORT, "POST", "/api/auth/login", {
        email: testEmail,
        password: "IncorrectPassword!",
      });
      if (failRes.status !== 401) {
        allFailedAsExpected = false;
        console.error(`Attempt ${i} unexpectedly returned status ${failRes.status}`);
      }
    }
    assert(
      allFailedAsExpected,
      "5 consecutive failed login attempts all return 401 Unauthorized"
    );

    // 11c: 6th attempt MUST be blocked by rate limiter with HTTP 429
    const res11Blocked = await request(TEST_PORT, "POST", "/api/auth/login", {
      email: testEmail,
      password: updatedPassword, // Even with correct password, IP is now rate-limited
    });
    assert(
      res11Blocked.status === 429 &&
        res11Blocked.body.code === "TOO_MANY_REQUESTS" &&
        res11Blocked.body.message.includes("Too many failed login attempts"),
      "6th login attempt triggers HTTP 429 TOO_MANY_REQUESTS with standard error payload",
      JSON.stringify(res11Blocked.body)
    );

    // 11d: Check RateLimit headers presence
    const hasRateLimitHeader =
      res11Blocked.headers["ratelimit-limit"] !== undefined ||
      res11Blocked.headers["retry-after"] !== undefined;
    assert(
      hasRateLimitHeader,
      "HTTP 429 response includes RateLimit or Retry-After standard header"
    );

    // Disable rate limiter again for cleanup
    process.env.DISABLE_RATE_LIMIT = "true";

    // =========================================================================
    // TEST 12: Profile Endpoint Data Sanitization (GET /api/auth/me)
    // =========================================================================
    console.log("\n📋 Test 12: Profile Endpoint Data Sanitization (GET /api/auth/me)");
    const res12 = await request(TEST_PORT, "GET", "/api/auth/me", undefined, activeSessionCookies);
    const userProfile = res12.body.data?.user;

    const hasNoHash = userProfile?.passwordHash === undefined;
    const hasNoPassword = userProfile?.password === undefined;
    const hasRequiredFields =
      userProfile?.id === owner.id &&
      userProfile?.email === testEmail &&
      userProfile?.role === "OWNER" &&
      userProfile?.isActive === true;

    assert(
      res12.status === 200 && hasNoHash && hasNoPassword && hasRequiredFields,
      "GET /api/auth/me returns 200 with sanitized profile (never exposes passwordHash or password)",
      JSON.stringify(userProfile)
    );

    // =========================================================================
    // Clean up: Reset owner password back to baseline and restore active status
    // =========================================================================
    const baselineSalt = await bcrypt.genSalt(10);
    const baselineHash = await bcrypt.hash("Admin@StayNest2026", baselineSalt);
    await prisma.user.update({
      where: { id: owner.id },
      data: { passwordHash: baselineHash, isActive: true },
    });

    console.log("\n================================================================");
    console.log(`📊 Test Summary: ${passedTests}/${totalTests} Security Assertions Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log("================================================================\n");

    if (passedTests === totalTests) {
      console.log("🎉 ALL PHASE 3.1 SECURITY AUDIT TESTS PASSED PERFECTLY!");
    } else {
      throw new Error(`Some security audit tests failed (${passedTests}/${totalTests})`);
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
