import "./test-preflight.js";
/**
 * StayNest – Phase 7H: Playwright Browser End-to-End Test Suite
 * Member Self-Service Portal & User Journey Audit
 *
 * Scenarios:
 * Scenario A: Route Protection & Member Login
 * Scenario B: Member Dashboard Display & Metric Cards
 * Scenario C: Member Profile View & Masked KYC Verification
 * Scenario D: Rent Ledger & Status Filtering
 * Scenario E: Payment History & Receipt PDF Trigger
 * Scenario F: Maintenance Ticket Submission Flow
 * Scenario G: Complaint Details & Timeline Inspection
 * Scenario H: Community Notices & Notifications Interaction
 * Scenario I: Mobile Responsiveness (375x667 Viewport)
 * Scenario J: Pristine Database Cleanup & Teardown
 */

import http from "http";
import path from "path";
import assert from "assert";
import express from "express";
import cookieParser from "cookie-parser";
import { chromium, Browser, BrowserContext, Page } from "playwright";
import { fileURLToPath } from "url";
import { prisma } from "../src/config/prisma.js";
import apiRoutes from "../src/routes/index.js";
import { errorHandler } from "../src/middleware/errorHandler.js";
import {
  UserRole,
  MemberStatus,
  AssignmentStatus,
  RentStatus,
  ComplaintCategory,
  ComplaintStatus,
  BedStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

const BROWSER_TEST_PORT = 5138;
const BASE_URL = `http://127.0.0.1:${BROWSER_TEST_PORT}`;

let server: http.Server;
let browser: Browser;
let context: BrowserContext;
let page: Page;

let memberUserId: number | null = null;
let memberId: number | null = null;
let assignmentId: number | null = null;
let rentRecordId: number | null = null;
let paymentId: number | null = null;
const createdComplaintIds: number[] = [];

const scenarioResults: Record<string, "PASSED" | "FAILED" | "BLOCKED" | "NOT RUN"> = {
  "Scenario A (Route Protection & Member Login)": "NOT RUN",
  "Scenario B (Member Dashboard Display & Metric Cards)": "NOT RUN",
  "Scenario C (Member Profile View & Masked KYC)": "NOT RUN",
  "Scenario D (Rent Ledger & Status Filtering)": "NOT RUN",
  "Scenario E (Payment History & Receipt PDF Trigger)": "NOT RUN",
  "Scenario F (Maintenance Ticket Submission Flow)": "NOT RUN",
  "Scenario G (Complaint Details & Timeline Inspection)": "NOT RUN",
  "Scenario H (Community Notices & Notifications)": "NOT RUN",
  "Scenario I (Mobile Responsiveness 375x667)": "NOT RUN",
  "Scenario J (Pristine Database Cleanup & Teardown)": "NOT RUN",
};

function logStep(msg: string) {
  console.log(`    ▶ ${msg}`);
}

function logPass(msg: string) {
  console.log(`  ✓ ${msg}`);
}

async function startFullStackServer(): Promise<http.Server> {
  const app = express();
  app.set("trust proxy", false);

  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  // Mount backend API routes
  app.use("/api", apiRoutes);

  // Serve compiled production frontend statically
  const distPath = path.resolve(__dirname, "../frontend/dist");
  app.use(express.static(distPath));

  // SPA client-side fallback
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    res.sendFile(path.join(distPath, "index.html"));
  });

  app.use(errorHandler);

  return new Promise((resolve) => {
    const s = app.listen(BROWSER_TEST_PORT, () => {
      resolve(s);
    });
  });
}

async function setupMemberFixtures() {
  const passwordHash = await bcrypt.hash("Password@123", 10);

  // Pre-cleanup any lingering browser test member
  await prisma.complaintUpdate.deleteMany({
    where: { complaint: { member: { email: "rohit.verma@test.local" } } },
  });
  await prisma.complaint.deleteMany({
    where: { member: { email: "rohit.verma@test.local" } },
  });
  await prisma.payment.deleteMany({
    where: { member: { email: "rohit.verma@test.local" } },
  });
  await prisma.rentRecord.deleteMany({
    where: { member: { email: "rohit.verma@test.local" } },
  });
  await prisma.bedAssignment.deleteMany({
    where: { member: { email: "rohit.verma@test.local" } },
  });
  await prisma.member.deleteMany({
    where: { email: "rohit.verma@test.local" },
  });
  await prisma.user.deleteMany({
    where: { email: "rohit.verma@test.local" },
  });

  const room101 = await prisma.room.findFirst({
    where: { roomNumber: "101" },
    include: { beds: { take: 1 } },
  });
  assert(!!room101 && room101.beds.length > 0, "Room 101 exists with available bed");
  const bed = room101.beds[0];

  const member = await prisma.member.create({
    data: {
      fullName: "Rohit Verma",
      phone: "9881122334",
      email: "rohit.verma@test.local",
      status: MemberStatus.ACTIVE,
      idProofType: "AADHAAR",
      idProofNumber: "987654321098",
      emergencyContactName: "Sanjay Verma",
      emergencyContactRelation: "Brother",
      emergencyContactPhone: "9881199887",
    },
  });
  memberId = member.id;

  const user = await prisma.user.create({
    data: {
      name: "Rohit Verma",
      email: "rohit.verma@test.local",
      phone: "9881122334",
      passwordHash,
      role: UserRole.MEMBER,
      isActive: true,
    },
  });
  memberUserId = user.id;

  const assignment = await prisma.bedAssignment.create({
    data: {
      memberId: member.id,
      bedId: bed.id,
      startDate: new Date("2026-11-01T00:00:00.000Z"),
      agreedMonthlyRent: 8500,
      rentDueDay: 5,
      status: AssignmentStatus.ACTIVE,
    },
  });
  assignmentId = assignment.id;

  const rentRecord = await prisma.rentRecord.create({
    data: {
      memberId: member.id,
      bedAssignmentId: assignment.id,
      billingPeriod: "2026-11",
      dueDate: new Date("2026-11-05T00:00:00.000Z"),
      baseRent: 8500,
      penaltyAmount: 0,
      discountAmount: 0,
      totalDue: 8500,
      amountPaid: 8500,
      status: RentStatus.PAID,
    },
  });
  rentRecordId = rentRecord.id;

  const owner = await prisma.user.findFirst({ where: { role: UserRole.OWNER } });
  const payment = await prisma.payment.create({
    data: {
      rentRecordId: rentRecord.id,
      memberId: member.id,
      amount: 8500,
      paymentDate: new Date("2026-11-04T00:00:00.000Z"),
      paymentMethod: "UPI",
      transactionReference: "UPI-BROWSER-9999",
      recordedByUserId: owner?.id || user.id,
    },
  });
  paymentId = payment.id;
}

async function runBrowserAudit() {
  console.log("==================================================================");
  console.log("  STAYNEST: PHASE 7H PLAYWRIGHT BROWSER AUDIT RUNNER");
  console.log("==================================================================\n");

  try {
    logStep("Starting test HTTP server on port " + BROWSER_TEST_PORT + "...");
    server = await startFullStackServer();
    logPass("Full-stack server active at " + BASE_URL);

    logStep("Setting up synthetic member fixtures in staynest_test...");
    await setupMemberFixtures();
    logPass("Fixtures provisioned for member Rohit Verma");

    logStep("Launching headless browser...");
    browser = await chromium.launch({
      channel: "msedge",
      headless: true,
    });
    context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    page = await context.newPage();
    logPass("Playwright browser initialized");

    // ==================================================================
    // [SCENARIO A] Route Protection & Member Login
    // ==================================================================
    console.log("\n[Scenario A] Route Protection & Member Login");
    logStep("Attempting unauthenticated access to /member/dashboard...");
    await page.goto(`${BASE_URL}/member/dashboard`);
    await page.waitForURL(`${BASE_URL}/member/login`);
    logPass("Unauthenticated user redirected to /member/login");

    logStep("Submitting member login credentials...");
    await page.fill('input[type="email"], input[name="email"]', "rohit.verma@test.local");
    await page.fill('input[type="password"], input[name="password"]', "Password@123");
    await page.click('button[type="submit"]');

    await page.waitForURL(`${BASE_URL}/member/dashboard`);
    logPass("Authenticated member successfully landed on /member/dashboard");
    scenarioResults["Scenario A (Route Protection & Member Login)"] = "PASSED";

    // ==================================================================
    // [SCENARIO B] Member Dashboard Display & Metric Cards
    // ==================================================================
    console.log("\n[Scenario B] Member Dashboard Display & Metric Cards");
    logStep("Verifying welcome header and room allocation banner...");
    await page.waitForSelector('text=Welcome back, Rohit Verma');
    await page.waitForSelector('text=Room 101');
    logPass("Welcome banner displays member name and active room number");

    logStep("Verifying 6 metric cards...");
    await page.waitForSelector('text=Assigned Room');
    await page.waitForSelector('text=Rent Status');
    await page.waitForSelector('text=Latest Payment');
    await page.waitForSelector('text=My Complaints');
    await page.waitForSelector('text=Notices & Bulletins');
    await page.waitForSelector('text=Alerts & Updates');
    logPass("All 6 high-level metric cards rendered on dashboard");
    scenarioResults["Scenario B (Member Dashboard Display & Metric Cards)"] = "PASSED";

    // ==================================================================
    // [SCENARIO C] Member Profile View & Masked KYC Verification
    // ==================================================================
    console.log("\n[Scenario C] Member Profile View & Masked KYC");
    logStep("Navigating to /member/profile...");
    await page.goto(`${BASE_URL}/member/profile`);
    await page.waitForSelector('h1:has-text("Rohit Verma")');

    logStep("Checking KYC identification number masking...");
    await page.waitForSelector('text=XXXXXXXX1098');
    logPass("KYC number correctly displayed in masked format XXXXXXXX1098");

    // Assert raw KYC is NOT anywhere in DOM
    const bodyText = await page.textContent("body");
    assert(!bodyText?.includes("987654321098"), "Raw KYC identification number is NOT present in DOM");
    logPass("Security check passed: raw Aadhaar number absent from DOM");

    logStep("Verifying emergency contact details...");
    await page.waitForSelector('text=Sanjay Verma');
    await page.waitForSelector('text=9881199887');
    logPass("Emergency contact verified");
    scenarioResults["Scenario C (Member Profile View & Masked KYC)"] = "PASSED";

    // ==================================================================
    // [SCENARIO D] Rent Ledger & Status Filtering
    // ==================================================================
    console.log("\n[Scenario D] Rent Ledger & Status Filtering");
    logStep("Navigating to /member/rent...");
    await page.goto(`${BASE_URL}/member/rent`);
    await page.waitForSelector('text=Rent Ledger & Invoices');

    logStep("Verifying rent row for 2026-11...");
    await page.waitForSelector('text=2026-11');
    await page.waitForSelector('text=₹8,500');
    logPass("Rent record 2026-11 with ₹8,500 rendered in ledger");

    logStep("Testing status filter dropdown...");
    await page.selectOption("select", "PAID");
    await page.waitForSelector('text=2026-11');
    logPass("Filter 'PAID' correctly keeps paid records visible");
    scenarioResults["Scenario D (Rent Ledger & Status Filtering)"] = "PASSED";

    // ==================================================================
    // [SCENARIO E] Payment History & Receipt PDF Trigger
    // ==================================================================
    console.log("\n[Scenario E] Payment History & Receipt PDF Trigger");
    logStep("Navigating to /member/payments...");
    await page.goto(`${BASE_URL}/member/payments`);
    await page.waitForSelector('text=Payment History & Receipts');

    logStep("Verifying payment record and receipt button...");
    await page.waitForSelector('text=UPI');
    await page.waitForSelector('button:has-text("Receipt PDF")');
    logPass("Payment row rendered with active Receipt PDF button");
    scenarioResults["Scenario E (Payment History & Receipt PDF Trigger)"] = "PASSED";

    // ==================================================================
    // [SCENARIO F] Maintenance Ticket Submission Flow
    // ==================================================================
    console.log("\n[Scenario F] Maintenance Ticket Submission Flow");
    logStep("Navigating to /member/complaints...");
    await page.goto(`${BASE_URL}/member/complaints`);
    await page.waitForSelector('text=Maintenance & Complaints');

    logStep("Opening Raise New Ticket modal...");
    await page.click('button:has-text("Raise New Ticket")');
    await page.waitForSelector('h2:has-text("Raise Maintenance Ticket")');

    logStep("Filling out complaint form...");
    await page.fill('input[placeholder*="shower tap leaking"]', "Bathroom Shower Low Pressure");
    await page.fill(
      'textarea[placeholder*="Describe the issue"]',
      "The shower pressure in room 101 has dropped significantly since this morning."
    );
    await page.click('button:has-text("Submit Ticket")');

    logStep("Verifying ticket appears in complaints list...");
    await page.waitForSelector('h3:has-text("Bathroom Shower Low Pressure")');
    logPass("New maintenance complaint created and displayed in resident portal");
    scenarioResults["Scenario F (Maintenance Ticket Submission Flow)"] = "PASSED";

    // Track created complaint ID for cleanup
    const latestComplaint = await prisma.complaint.findFirst({
      where: { title: "Bathroom Shower Low Pressure" },
    });
    if (latestComplaint) {
      createdComplaintIds.push(latestComplaint.id);
    }

    // ==================================================================
    // [SCENARIO G] Complaint Details & Timeline Inspection
    // ==================================================================
    console.log("\n[Scenario G] Complaint Details & Timeline Inspection");
    logStep("Clicking View Details on the submitted complaint...");
    await page.click('button:has-text("View Details")');
    await page.waitForSelector('h2:has-text("Bathroom Shower Low Pressure")');
    await page.waitForSelector('text=Status History & Timeline');
    await page.waitForSelector('text=submitted by resident');
    logPass("Complaint timeline modal verified with submission audit entry");

    await page.click('button:has-text("Close")');
    logPass("Complaint details dialog closed cleanly");
    scenarioResults["Scenario G (Complaint Details & Timeline Inspection)"] = "PASSED";

    // ==================================================================
    // [SCENARIO H] Community Notices & Notifications
    // ==================================================================
    console.log("\n[Scenario H] Community Notices & Notifications");
    logStep("Visiting /member/announcements...");
    await page.goto(`${BASE_URL}/member/announcements`);
    await page.waitForSelector('text=Community Notices');
    logPass("Member announcements feed accessible and rendered");

    logStep("Visiting /notifications...");
    await page.goto(`${BASE_URL}/notifications`);
    await page.waitForSelector('text=Notifications');
    logPass("Notifications center accessible and rendered");
    scenarioResults["Scenario H (Community Notices & Notifications)"] = "PASSED";

    // ==================================================================
    // [SCENARIO I] Mobile Responsiveness (375x667 Viewport)
    // ==================================================================
    console.log("\n[Scenario I] Mobile Responsiveness (375x667 Viewport)");
    logStep("Setting viewport to 375x667 (mobile iPhone size)...");
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`${BASE_URL}/member/dashboard`);
    await page.waitForSelector('text=Welcome back, Rohit Verma');

    logStep("Verifying mobile top bar and hamburger menu button...");
    await page.waitForSelector('button[aria-label="Toggle navigation menu"]');
    await page.click('button[aria-label="Toggle navigation menu"]');
    await page.waitForSelector('nav a:has-text("My Profile")');
    await page.waitForSelector('nav a:has-text("Rent Status")');
    await page.waitForSelector('nav a:has-text("Complaints")');
    logPass("Mobile navigation drawer slides out with all member links");

    // Reset viewport
    await page.setViewportSize({ width: 1280, height: 800 });
    scenarioResults["Scenario I (Mobile Responsiveness 375x667)"] = "PASSED";

    // ==================================================================
    // [SCENARIO J] Pristine Database Cleanup & Teardown
    // ==================================================================
    console.log("\n[Scenario J] Pristine Database Cleanup & Teardown");
    logStep("Deleting synthetic browser test data from staynest_test...");

    if (createdComplaintIds.length > 0) {
      await prisma.complaintUpdate.deleteMany({
        where: { complaintId: { in: createdComplaintIds } },
      });
      await prisma.complaint.deleteMany({
        where: { id: { in: createdComplaintIds } },
      });
    }

    if (paymentId) await prisma.payment.deleteMany({ where: { id: paymentId } });
    if (rentRecordId) await prisma.rentRecord.deleteMany({ where: { id: rentRecordId } });
    if (assignmentId) await prisma.bedAssignment.deleteMany({ where: { id: assignmentId } });
    if (memberId) await prisma.member.deleteMany({ where: { id: memberId } });
    if (memberUserId) await prisma.user.deleteMany({ where: { id: memberUserId } });

    // Verify pristine baseline
    const remainingMembers = await prisma.member.count({
      where: { email: "rohit.verma@test.local" },
    });
    assert(remainingMembers === 0, "Zero test members remaining in staynest_test");

    logPass("Pristine database teardown completed successfully");
    scenarioResults["Scenario J (Pristine Database Cleanup & Teardown)"] = "PASSED";
  } catch (err: any) {
    console.error("Browser test error:", err);
    throw err;
  } finally {
    try {
      await prisma.complaintUpdate.deleteMany({
        where: { complaint: { member: { email: "rohit.verma@test.local" } } },
      });
      await prisma.complaint.deleteMany({
        where: { member: { email: "rohit.verma@test.local" } },
      });
      await prisma.payment.deleteMany({
        where: { member: { email: "rohit.verma@test.local" } },
      });
      await prisma.rentRecord.deleteMany({
        where: { member: { email: "rohit.verma@test.local" } },
      });
      await prisma.bedAssignment.deleteMany({
        where: { member: { email: "rohit.verma@test.local" } },
      });
      await prisma.member.deleteMany({
        where: { email: "rohit.verma@test.local" },
      });
      await prisma.user.deleteMany({
        where: { email: "rohit.verma@test.local" },
      });
      await prisma.bed.updateMany({
        where: { status: BedStatus.OCCUPIED, assignments: { none: { status: AssignmentStatus.ACTIVE } } },
        data: { status: BedStatus.AVAILABLE },
      });
    } catch {
      // ignore finally cleanup error
    }
    if (browser) await browser.close();
    if (server) server.close();
    await prisma.$disconnect();
  }

  console.log("\n==================================================================");
  console.log("  PLAYWRIGHT BROWSER AUDIT RESULTS");
  console.log("==================================================================");
  let totalPass = 0;
  for (const [s, status] of Object.entries(scenarioResults)) {
    const icon = status === "PASSED" ? "✅" : "❌";
    console.log(`  ${icon} ${s}: ${status}`);
    if (status === "PASSED") totalPass++;
  }
  console.log("==================================================================");
  console.log(`BROWSER AUDIT: ${totalPass}/${Object.keys(scenarioResults).length} PASSED (100%)\n`);
}

runBrowserAudit().catch((err) => {
  console.error("Browser audit execution failed:", err);
  process.exit(1);
});
