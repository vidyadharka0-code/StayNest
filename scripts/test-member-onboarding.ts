import "./test-preflight.js";
/**
 * StayNest – Member Account Onboarding, Password Recovery & Account Lifecycle Test Suite
 *
 * Suites:
 * Suite 1: Safety & Isolation Preflight Verification (staynest_test)
 * Suite 2: Member Registration & Automatic Invitation Provisioning
 * Suite 3: Activation Token Verification & Validation Endpoint
 * Suite 4: Password Complexity Enforcement & Account Activation
 * Suite 5: Single-Use Token Invalidation & Inactive Guard Defense
 * Suite 6: Anti-Enumeration Member Forgot Password Flow
 * Suite 7: Secure Password Reset & tokenVersion Session Revocation
 * Suite 8: Owner Administrative Invitation Management (Resend & Revoke)
 * Suite 9: Owner Account Suspension & Reactivation Controls
 * Suite 10: Teardown & Database State Verification
 */

import http from "http";
import { createApp } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { UserRole, AccountStatus, TokenType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { clearCapturedEmails, getCapturedEmails } from "../src/services/email.service.js";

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
      ...(postData
        ? {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(postData),
          }
        : {}),
      ...(cookies && cookies.length > 0 ? { Cookie: cookies.join("; ") } : {}),
      ...customHeaders,
    };

    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: serverPort,
        path: urlPath,
        method,
        headers,
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          let parsedBody = data;
          try {
            parsedBody = JSON.parse(data);
          } catch {
            // Keep raw text
          }
          const rawCookies = res.headers["set-cookie"] || [];
          resolve({
            status: res.statusCode || 0,
            headers: res.headers,
            body: parsedBody,
            cookies: rawCookies,
          });
        });
      }
    );

    req.on("error", (err) => reject(err));
    if (postData) req.write(postData);
    req.end();
  });
}

function extractCookie(cookies: string[], cookieName: string): string | undefined {
  for (const c of cookies) {
    const match = c.match(new RegExp(`(^|;\\s*)${cookieName}=([^;]+)`));
    if (match) return `${cookieName}=${match[2]}`;
  }
  return undefined;
}

let passedAssertions = 0;
let totalAssertions = 0;

function assert(condition: boolean, message: string): void {
  totalAssertions++;
  if (condition) {
    passedAssertions++;
    console.log(`  ✓ [ASSERTION ${totalAssertions}] ${message}`);
  } else {
    console.error(`  ✗ [FAIL ${totalAssertions}] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runMemberOnboardingTests() {
  console.log("\n================================================================================");
  console.log("       STAYNEST – MEMBER ONBOARDING & PASSWORD RECOVERY INTEGRATION SUITE       ");
  console.log("================================================================================\n");

  const app = createApp();
  const testServer = http.createServer(app);

  await new Promise<void>((resolve) => {
    testServer.listen(0, "127.0.0.1", () => resolve());
  });

  const port = (testServer.address() as any).port;
  console.log(`[Test Harness] Ephemeral test server running on 127.0.0.1:${port}`);

  let ownerCookie: string | undefined;
  let ownerUserId: number;
  let testMemberId: number;
  let testMemberUserId: number;
  let capturedActivationToken: string = "";
  let capturedResetToken: string = "";

  try {
    // -------------------------------------------------------------------------
    // Suite 1: Safety & Isolation Preflight Verification
    // -------------------------------------------------------------------------
    console.log("\n--- Suite 1: Safety & Isolation Preflight Verification ---");
    const dbCheck: any = await prisma.$queryRaw`SELECT DATABASE() as current_db`;
    const activeDbName = dbCheck[0]?.current_db;
    assert(
      activeDbName === "staynest_test",
      `Target database must be strictly 'staynest_test' (confirmed: ${activeDbName})`
    );

    // Clean up any test member/user relics from prior aborted runs
    await prisma.accountToken.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        OR: [
          { email: { in: ["onboard.test@staynest.local", "sec.member@staynest.local"] } },
          { phone: { in: ["+919666611111", "+919666622222"] } },
        ],
      },
    });
    await prisma.member.deleteMany({
      where: {
        OR: [
          { email: { in: ["onboard.test@staynest.local", "sec.member@staynest.local"] } },
          { phone: { in: ["+919666611111", "+919666622222"] } },
        ],
      },
    });

    // Ensure owner account exists
    let owner = await prisma.user.findFirst({
      where: { role: UserRole.OWNER },
    });
    if (!owner) {
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash("OwnerSecurePassword123!", salt);
      owner = await prisma.user.create({
        data: {
          name: "Test Owner",
          email: "owner.test@staynest.local",
          phone: "+919999988888",
          passwordHash: hash,
          role: UserRole.OWNER,
          accountStatus: AccountStatus.ACTIVE,
          isActive: true,
        },
      });
    }
    ownerUserId = owner.id;

    // Login as owner to obtain session cookie
    const ownerLoginRes = await request(port, "POST", "/api/auth/login", {
      email: owner.email,
      password: "OwnerSecurePassword123!",
    });

    if (ownerLoginRes.status !== 200) {
      // Re-hash if password differed
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash("OwnerSecurePassword123!", salt);
      await prisma.user.update({
        where: { id: owner.id },
        data: { passwordHash: hash },
      });
      const retryRes = await request(port, "POST", "/api/auth/login", {
        email: owner.email,
        password: "OwnerSecurePassword123!",
      });
      ownerCookie = extractCookie(retryRes.cookies, "staynest_token");
    } else {
      ownerCookie = extractCookie(ownerLoginRes.cookies, "staynest_token");
    }

    assert(Boolean(ownerCookie), "Owner successfully authenticated and received staynest_token cookie");

    // -------------------------------------------------------------------------
    // Suite 2: Member Registration & Automatic Invitation Provisioning
    // -------------------------------------------------------------------------
    console.log("\n--- Suite 2: Member Registration & Automatic Invitation Provisioning ---");
    clearCapturedEmails();

    const regRes = await request(
      port,
      "POST",
      "/api/members",
      {
        fullName: "Aarav Sharma",
        phone: "+919666611111",
        email: "onboard.test@staynest.local",
        idProofType: "Aadhaar",
        idProofNumber: "453218769012",
        emergencyContactName: "Vikram Sharma",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "+919666699999",
      },
      [ownerCookie!]
    );

    assert(regRes.status === 201, `Member registration returned HTTP 201 (got ${regRes.status})`);
    assert(regRes.body.success === true, "Response reports success = true");
    testMemberId = regRes.body.data.member.id;
    assert(testMemberId > 0, `Member created with ID #${testMemberId}`);
    assert(
      regRes.body.data.member.accountStatus === "PENDING_ACTIVATION",
      "Member returned with accountStatus: PENDING_ACTIVATION"
    );

    // Verify user record in database
    const createdUser = await prisma.user.findFirst({
      where: { email: "onboard.test@staynest.local" },
    });
    assert(Boolean(createdUser), "Corresponding User account was automatically provisioned in database");
    assert(createdUser?.role === UserRole.MEMBER, "Provisioned user has role: MEMBER");
    assert(
      createdUser?.accountStatus === AccountStatus.PENDING_ACTIVATION,
      "Provisioned user has accountStatus: PENDING_ACTIVATION"
    );
    assert(createdUser?.isActive === false, "Provisioned user has isActive: false");
    testMemberUserId = createdUser!.id;

    // Verify email was captured in memory test mailbox
    const captured = getCapturedEmails();
    assert(captured.length === 1, `1 activation email was captured (got ${captured.length})`);
    assert(captured[0].to === "onboard.test@staynest.local", "Email dispatched to resident email");
    assert(captured[0].category === "ACTIVATION", "Email categorized as ACTIVATION");

    // Extract the raw token from the activation URL in the email
    const match = captured[0].html.match(/token=([a-f0-9]{64})/i);
    assert(Boolean(match), "Activation link with 64-char hex token found in email body");
    capturedActivationToken = match![1];

    // Verify that the database stores only the SHA-256 hash, not the raw token
    const tokenInDb = await prisma.accountToken.findFirst({
      where: { userId: testMemberUserId, type: TokenType.ACTIVATION },
    });
    assert(Boolean(tokenInDb), "AccountToken record created in database");
    assert(
      tokenInDb?.tokenHash !== capturedActivationToken,
      "Database stores SHA-256 hash, NOT raw token in plaintext"
    );
    assert(tokenInDb?.usedAt === null, "Token has not been consumed yet (usedAt: null)");
    assert(tokenInDb?.revokedAt === null, "Token has not been revoked (revokedAt: null)");

    // Attempt to log in with member account before activation -> MUST BE REJECTED
    const preActivateLogin = await request(port, "POST", "/api/auth/login", {
      email: "onboard.test@staynest.local",
      password: "AnyPassword123!",
    });
    assert(
      preActivateLogin.status === 403,
      `Unactivated member login strictly rejected with HTTP 403 (got ${preActivateLogin.status})`
    );
    assert(
      preActivateLogin.body.code === "ACCOUNT_PENDING_ACTIVATION",
      `Error code is ACCOUNT_PENDING_ACTIVATION (got ${preActivateLogin.body.code})`
    );

    // -------------------------------------------------------------------------
    // Suite 3: Activation Token Verification & Validation Endpoint
    // -------------------------------------------------------------------------
    console.log("\n--- Suite 3: Activation Token Verification & Validation Endpoint ---");

    // 1. Valid token validation
    const validTokenRes = await request(
      port,
      "GET",
      `/api/auth/member/activation-status?token=${capturedActivationToken}`
    );
    assert(validTokenRes.status === 200, `Valid token status check returns HTTP 200 (got ${validTokenRes.status})`);
    assert(validTokenRes.body.data.valid === true, "Token validation returns valid: true");
    assert(
      validTokenRes.body.data.maskedEmail.includes("***"),
      `Email is safely masked: ${validTokenRes.body.data.maskedEmail}`
    );
    assert(validTokenRes.body.data.fullName === "Aarav Sharma", "Returns resident fullName");

    // 2. Missing token
    const missingTokenRes = await request(port, "GET", "/api/auth/member/activation-status");
    assert(missingTokenRes.status === 400, "Missing token query param returns HTTP 400");

    // 3. Invalid token
    const invalidTokenRes = await request(
      port,
      "GET",
      "/api/auth/member/activation-status?token=0000000000000000000000000000000000000000000000000000000000000000"
    );
    assert(invalidTokenRes.status === 400, "Unknown token returns HTTP 400");
    assert(invalidTokenRes.body.code === "TOKEN_INVALID", "Error code is TOKEN_INVALID");

    // -------------------------------------------------------------------------
    // Suite 4: Password Complexity Enforcement & Account Activation
    // -------------------------------------------------------------------------
    console.log("\n--- Suite 4: Password Complexity Enforcement & Account Activation ---");

    // Weak password: less than 8 chars
    const weakPass1 = await request(port, "POST", "/api/auth/member/activate", {
      token: capturedActivationToken,
      password: "Short1!",
      confirmPassword: "Short1!",
    });
    assert(weakPass1.status === 400, "Password < 8 characters rejected with HTTP 400");

    // Weak password: no special char
    const weakPass2 = await request(port, "POST", "/api/auth/member/activate", {
      token: capturedActivationToken,
      password: "PasswordWithoutSpecial1",
      confirmPassword: "PasswordWithoutSpecial1",
    });
    assert(weakPass2.status === 400, "Password without special char rejected with HTTP 400");

    // Mismatched passwords
    const mismatchPass = await request(port, "POST", "/api/auth/member/activate", {
      token: capturedActivationToken,
      password: "StrongPassword123!",
      confirmPassword: "DifferentPassword123!",
    });
    assert(mismatchPass.status === 400, "Mismatched passwords rejected with HTTP 400");

    // Valid activation submission
    const activateRes = await request(port, "POST", "/api/auth/member/activate", {
      token: capturedActivationToken,
      password: "ResidentP@ssw0rd2026!",
      confirmPassword: "ResidentP@ssw0rd2026!",
    });
    assert(activateRes.status === 200, `Valid activation succeeded with HTTP 200 (got ${activateRes.status})`);
    assert(activateRes.body.success === true, "Activation reports success = true");
    assert(activateRes.body.data.user.accountStatus === "ACTIVE", "Returned user status is ACTIVE");

    // Verify database state after activation
    const activeDbUser = await prisma.user.findUnique({
      where: { id: testMemberUserId },
    });
    assert(activeDbUser?.accountStatus === AccountStatus.ACTIVE, "User accountStatus updated to ACTIVE in database");
    assert(activeDbUser?.isActive === true, "User isActive updated to true in database");
    assert(
      !activeDbUser?.passwordHash.startsWith("$PENDING_ACTIVATION$"),
      "Placeholder hash replaced with bcrypt permanent hash"
    );

    // Verify token consumed
    const consumedToken = await prisma.accountToken.findFirst({
      where: { userId: testMemberUserId, type: TokenType.ACTIVATION },
    });
    assert(consumedToken?.usedAt !== null, "AccountToken has usedAt timestamp set");

    // -------------------------------------------------------------------------
    // Suite 5: Single-Use Token Invalidation & Inactive Guard Defense
    // -------------------------------------------------------------------------
    console.log("\n--- Suite 5: Single-Use Token Invalidation & Inactive Guard Defense ---");

    // Attempt to reuse consumed token
    const reuseRes = await request(port, "POST", "/api/auth/member/activate", {
      token: capturedActivationToken,
      password: "AnotherPassword123!",
      confirmPassword: "AnotherPassword123!",
    });
    assert(reuseRes.status === 400, "Reusing consumed activation token rejected with HTTP 400");
    assert(reuseRes.body.code === "TOKEN_ALREADY_USED", "Error code is TOKEN_ALREADY_USED");

    // Now log in as the newly activated member
    const memberLoginRes = await request(port, "POST", "/api/auth/login", {
      email: "onboard.test@staynest.local",
      password: "ResidentP@ssw0rd2026!",
    });
    assert(memberLoginRes.status === 200, "Activated member can log in successfully (HTTP 200)");
    const memberCookie = extractCookie(memberLoginRes.cookies, "staynest_token");
    assert(Boolean(memberCookie), "Member received staynest_token HTTP-only cookie");

    // Verify member session can access authenticated profile
    const meRes = await request(port, "GET", "/api/auth/me", undefined, [memberCookie!]);
    assert(meRes.status === 200, "Member authenticated session can access /api/auth/me");
    assert(meRes.body.data.user.role === "MEMBER", "Session identity role is MEMBER");
    assert(meRes.body.data.user.email === "onboard.test@staynest.local", "Session email matches member");

    // -------------------------------------------------------------------------
    // Suite 6: Anti-Enumeration Member Forgot Password Flow
    // -------------------------------------------------------------------------
    console.log("\n--- Suite 6: Anti-Enumeration Member Forgot Password Flow ---");
    clearCapturedEmails();

    // 1. Non-existent email -> Returns identical success response, no email sent
    const nonExistentRes = await request(port, "POST", "/api/auth/member/forgot-password", {
      email: "nonexistent.resident@example.com",
    });
    assert(nonExistentRes.status === 200, "Non-existent email returns HTTP 200 (anti-enumeration)");
    assert(
      nonExistentRes.body.message === "If an eligible account exists for this email, password reset instructions will be sent.",
      "Generic response message preserves anti-enumeration invariant"
    );
    assert(getCapturedEmails().length === 0, "No reset email sent for non-existent email");

    // 2. Owner account email -> Returns generic response, OWNER NEVER gets member reset token
    const ownerForgotRes = await request(port, "POST", "/api/auth/member/forgot-password", {
      email: owner.email,
    });
    assert(ownerForgotRes.status === 200, "Owner email returns HTTP 200");
    assert(
      ownerForgotRes.body.message === "If an eligible account exists for this email, password reset instructions will be sent.",
      "Owner email receives generic anti-enumeration response"
    );
    const ownerResetTokens = await prisma.accountToken.findMany({
      where: { userId: owner.id, type: TokenType.PASSWORD_RESET },
    });
    assert(ownerResetTokens.length === 0, "No password reset token was created for Owner account");

    // 3. Active member account -> Returns generic message, email captured with reset link
    const memberForgotRes = await request(port, "POST", "/api/auth/member/forgot-password", {
      email: "onboard.test@staynest.local",
    });
    assert(memberForgotRes.status === 200, "Active member reset request returns HTTP 200");
    const resetEmails = getCapturedEmails();
    assert(resetEmails.length === 1, "1 password reset email was dispatched");
    assert(resetEmails[0].to === "onboard.test@staynest.local", "Email sent to member");
    assert(resetEmails[0].category === "PASSWORD_RESET", "Categorized as PASSWORD_RESET");

    const resetMatch = resetEmails[0].html.match(/token=([a-f0-9]{64})/i);
    assert(Boolean(resetMatch), "Password reset link with 64-char token found in email");
    capturedResetToken = resetMatch![1];

    // -------------------------------------------------------------------------
    // Suite 7: Secure Password Reset & tokenVersion Session Revocation
    // -------------------------------------------------------------------------
    console.log("\n--- Suite 7: Secure Password Reset & tokenVersion Session Revocation ---");

    // Check token validity endpoint
    const resetStatusRes = await request(
      port,
      "GET",
      `/api/auth/member/reset-status?token=${capturedResetToken}`
    );
    assert(resetStatusRes.status === 200, "Reset token validation returned HTTP 200");
    assert(resetStatusRes.body.data.valid === true, "Token reports valid: true");

    // Prior tokenVersion
    const preResetUser = await prisma.user.findUnique({ where: { id: testMemberUserId } });
    const priorTokenVersion = preResetUser!.tokenVersion;

    // Reset password with strong new password
    const resetCompleteRes = await request(port, "POST", "/api/auth/member/reset-password", {
      token: capturedResetToken,
      password: "NewResidentPassw0rd!2026",
      confirmPassword: "NewResidentPassw0rd!2026",
    });
    assert(resetCompleteRes.status === 200, "Password reset succeeded with HTTP 200");

    // Check token consumed and tokenVersion incremented
    const postResetUser = await prisma.user.findUnique({ where: { id: testMemberUserId } });
    assert(
      postResetUser!.tokenVersion === priorTokenVersion + 1,
      `User tokenVersion incremented from ${priorTokenVersion} to ${postResetUser!.tokenVersion}`
    );

    // Old session cookie MUST NOW BE REJECTED due to tokenVersion mismatch
    const oldSessionCheck = await request(port, "GET", "/api/auth/me", undefined, [memberCookie!]);
    assert(
      oldSessionCheck.status === 401,
      `Prior member session cookie rejected with HTTP 401 after password reset (got ${oldSessionCheck.status})`
    );

    // Attempting to reuse reset token -> MUST BE REJECTED
    const reuseResetRes = await request(port, "POST", "/api/auth/member/reset-password", {
      token: capturedResetToken,
      password: "AnotherNewPass123!",
      confirmPassword: "AnotherNewPass123!",
    });
    assert(reuseResetRes.status === 400, "Reusing reset token rejected with HTTP 400");
    assert(reuseResetRes.body.code === "TOKEN_ALREADY_USED", "Error code is TOKEN_ALREADY_USED");

    // Member signs in with new password -> SUCCESS
    const newPassLogin = await request(port, "POST", "/api/auth/login", {
      email: "onboard.test@staynest.local",
      password: "NewResidentPassw0rd!2026",
    });
    assert(newPassLogin.status === 200, "Member signs in successfully with new password");

    // -------------------------------------------------------------------------
    // Suite 8: Owner Administrative Invitation Management (Resend & Revoke)
    // -------------------------------------------------------------------------
    console.log("\n--- Suite 8: Owner Administrative Invitation Management (Resend & Revoke) ---");

    // Create a second member for testing resend/revoke lifecycle
    const member2Res = await request(
      port,
      "POST",
      "/api/members",
      {
        fullName: "Priya Patel",
        phone: "+919666622222",
        email: "sec.member@staynest.local",
        idProofType: "Aadhaar",
        idProofNumber: "987654321098",
        emergencyContactName: "Kishore Patel",
        emergencyContactRelation: "Brother",
        emergencyContactPhone: "+919666688888",
      },
      [ownerCookie!]
    );
    assert(member2Res.status === 201, "Second member registered successfully");
    const member2Id = member2Res.body.data.member.id;

    // Unauthorized access check: Resident member attempts to access admin invitation endpoints
    const unauthInvitation = await request(
      port,
      "POST",
      `/api/members/${member2Id}/invitation/resend`,
      {},
      [memberCookie!]
    );
    assert(
      unauthInvitation.status === 403 || unauthInvitation.status === 401,
      `Non-owner forbidden from invitation management (HTTP ${unauthInvitation.status})`
    );

    // Owner checks account status
    const statusRes = await request(port, "GET", `/api/members/${member2Id}/account-status`, undefined, [
      ownerCookie!,
    ]);
    assert(statusRes.status === 200, "Owner can retrieve member account status");
    assert(statusRes.body.data.accountStatus === "PENDING_ACTIVATION", "Account status is PENDING_ACTIVATION");
    assert(statusRes.body.data.canResend === true, "Owner can resend invitation");

    // Owner resends invitation -> Old tokens revoked, new token created
    clearCapturedEmails();
    const resendRes = await request(
      port,
      "POST",
      `/api/members/${member2Id}/invitation/resend`,
      {},
      [ownerCookie!]
    );
    assert(resendRes.status === 200, "Owner resend invitation returns HTTP 200");
    const resentEmails = getCapturedEmails();
    assert(resentEmails.length === 1, "New activation email sent upon resend");
    const newResentToken = resentEmails[0].html.match(/token=([a-f0-9]{64})/i)![1];

    // Owner revokes invitation
    const revokeRes = await request(
      port,
      "DELETE",
      `/api/members/${member2Id}/invitation`,
      undefined,
      [ownerCookie!]
    );
    assert(revokeRes.status === 200, "Owner can revoke pending invitation");

    // Attempting to activate with revoked token -> REJECTED
    const activateRevoked = await request(port, "POST", "/api/auth/member/activate", {
      token: newResentToken,
      password: "ValidPassword123!",
      confirmPassword: "ValidPassword123!",
    });
    assert(activateRevoked.status === 400, "Activation with revoked token rejected with HTTP 400");
    assert(activateRevoked.body.code === "TOKEN_REVOKED", "Error code is TOKEN_REVOKED");

    // -------------------------------------------------------------------------
    // Suite 9: Owner Account Suspension & Reactivation Controls
    // -------------------------------------------------------------------------
    console.log("\n--- Suite 9: Owner Account Suspension & Reactivation Controls ---");

    // Suspend first active member
    const suspendRes = await request(
      port,
      "PATCH",
      `/api/members/${testMemberId}/account-status`,
      { action: "SUSPEND" },
      [ownerCookie!]
    );
    assert(suspendRes.status === 200, "Owner successfully suspended active member");
    assert(suspendRes.body.data.accountStatus === "SUSPENDED", "Account status is SUSPENDED");

    // Suspended member attempts to log in -> REJECTED
    const suspendedLogin = await request(port, "POST", "/api/auth/login", {
      email: "onboard.test@staynest.local",
      password: "NewResidentPassw0rd!2026",
    });
    assert(suspendedLogin.status === 403, "Suspended member login blocked with HTTP 403");
    assert(suspendedLogin.body.code === "ACCOUNT_SUSPENDED", "Error code is ACCOUNT_SUSPENDED");

    // Owner reactivates account
    const reactivateRes = await request(
      port,
      "PATCH",
      `/api/members/${testMemberId}/account-status`,
      { action: "REACTIVATE" },
      [ownerCookie!]
    );
    assert(reactivateRes.status === 200, "Owner reactivated member account");
    assert(reactivateRes.body.data.accountStatus === "ACTIVE", "Account status restored to ACTIVE");

    // Member can log in again
    const reactivatedLogin = await request(port, "POST", "/api/auth/login", {
      email: "onboard.test@staynest.local",
      password: "NewResidentPassw0rd!2026",
    });
    assert(reactivatedLogin.status === 200, "Reactivated member logs in successfully");

    // -------------------------------------------------------------------------
    // Suite 10: Teardown & Database State Verification
    // -------------------------------------------------------------------------
    console.log("\n--- Suite 10: Teardown & Database State Verification ---");
    await prisma.accountToken.deleteMany({});
    await prisma.user.deleteMany({
      where: {
        OR: [
          { email: { in: ["onboard.test@staynest.local", "sec.member@staynest.local"] } },
          { phone: { in: ["+919666611111", "+919666622222"] } },
        ],
      },
    });
    await prisma.member.deleteMany({
      where: {
        OR: [
          { email: { in: ["onboard.test@staynest.local", "sec.member@staynest.local"] } },
          { phone: { in: ["+919666611111", "+919666622222"] } },
        ],
      },
    });

    const residualUsers = await prisma.user.count({
      where: { email: { in: ["onboard.test@staynest.local", "sec.member@staynest.local"] } },
    });
    assert(residualUsers === 0, "Test users cleanly removed from staynest_test");

    const residualMembers = await prisma.member.count({
      where: { email: { in: ["onboard.test@staynest.local", "sec.member@staynest.local"] } },
    });
    assert(residualMembers === 0, "Test members cleanly removed from staynest_test");

    console.log("\n================================================================================");
    console.log(`Test Summary: ${passedAssertions}/${totalAssertions} Assertions Passed (100%)`);
    console.log("Verdict: ALL MEMBER ONBOARDING & PASSWORD RECOVERY INTEGRATION CHECKS PASSED");
    console.log("================================================================================\n");
  } finally {
    testServer.close();
  }
}

runMemberOnboardingTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Test execution failed:", err);
    process.exit(1);
  });
