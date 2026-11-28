import "./test-preflight.js";
/**
 * StayNest – Phase 7E: Playwright Browser End-to-End Test Suite
 *
 * Runs browser automation covering:
 * Scenario A: Route Protection & Owner Login
 * Scenario B: Payment Summary Cards & Method Breakdown
 * Scenario C: Provision Test Payment & Table Directory Listing
 * Scenario D: Payment Details Dialog & Dedicated Page Route
 * Scenario E: Official PDF Receipt Download Verification
 * Scenario F: Controlled Payment Reversal Modal & Balance Restoration
 * Scenario G: CSV Export Action
 * Scenario H: Mobile Responsiveness (375x667 Viewport)
 * Scenario I: Pristine Database Cleanup & Teardown
 */

import http from "http";
import path from "path";
import express from "express";
import cookieParser from "cookie-parser";
import { chromium, Browser, BrowserContext, Page } from "playwright";
import { fileURLToPath } from "url";
import { prisma } from "../src/config/prisma.js";
import apiRoutes from "../src/routes/index.js";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { BedStatus, MemberStatus, AssignmentStatus } from "@prisma/client";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

const BROWSER_TEST_PORT = 5133;
const BASE_URL = `http://127.0.0.1:${BROWSER_TEST_PORT}`;

let server: http.Server;
let browser: Browser;
let context: BrowserContext;
let page: Page;

let syntheticMemberId: number | null = null;
let syntheticAssignmentId: number | null = null;
let syntheticRentId: number | null = null;
let syntheticPaymentId: number | null = null;
let targetBedId: number = 1;

const scenarioResults: Record<string, "PASSED" | "FAILED" | "BLOCKED" | "NOT RUN"> = {
  "Scenario A (Authentication & Route Protection)": "NOT RUN",
  "Scenario B (Payments Dashboard & Summary Cards)": "NOT RUN",
  "Scenario C (Table Directory & Search/Filters)": "NOT RUN",
  "Scenario D (Payment Details Dialog & Route)": "NOT RUN",
  "Scenario E (Official PDF Receipt Download)": "NOT RUN",
  "Scenario F (Controlled Reversal Modal & Status Update)": "NOT RUN",
  "Scenario G (CSV Export Generation)": "NOT RUN",
  "Scenario H (Mobile Responsiveness)": "NOT RUN",
  "Scenario I (Pristine Database Cleanup)": "NOT RUN",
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

async function runBrowserAudit() {
  console.log("==================================================================");
  console.log("  StayNest: Phase 7E Playwright Browser E2E Test Suite");
  console.log("==================================================================\n");

  server = await startFullStackServer();
  console.log(`✓ Full-stack test server active at ${BASE_URL}\n`);

  browser = await chromium.launch({
    channel: "msedge",
    headless: true,
  });

  context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    acceptDownloads: true,
  });

  page = await context.newPage();

  try {
    // -------------------------------------------------------------------------
    // SCENARIO A: Authentication & Route Protection
    // -------------------------------------------------------------------------
    console.log("[Scenario A] Route Protection & Owner Login");
    logStep("Navigating to /payments unauthenticated...");
    await page.goto(`${BASE_URL}/payments`, { waitUntil: "networkidle" });

    if (page.url().includes("/login")) {
      logPass("Unauthenticated request redirected to /login");
    } else {
      throw new Error(`Expected redirect to /login, got ${page.url()}`);
    }

    logStep("Entering owner credentials...");
    await page.fill('input[type="email"]', "vidyadharka0@gmail.com");
    await page.fill('input[type="password"]', "Admin@StayNest2026");
    await page.click('button[type="submit"]');

    await page.waitForURL(`${BASE_URL}/payments`, { timeout: 10000 });
    logPass("Successfully logged in and navigated to /payments");

    const headerText = await page.locator("h1:has-text('Payments Center')").innerText();
    if (!headerText.includes("Payments Center")) {
      throw new Error(`Expected 'Payments Center' header, got: ${headerText}`);
    }
    logPass("Payments Center header verified");

    scenarioResults["Scenario A (Authentication & Route Protection)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO B: Payments Dashboard & Summary Cards
    // -------------------------------------------------------------------------
    console.log("\n[Scenario B] Payment Summary Cards & Method Breakdown");
    await page.waitForSelector("text=Total Collections");
    logPass("Total Collections summary card rendered");

    await page.waitForSelector("text=Transactions");
    logPass("Transactions summary card rendered");

    await page.waitForSelector("text=Reversed Payments");
    logPass("Reversed Payments card rendered");

    await page.waitForSelector("text=Collection by Payment Method");
    logPass("Payment Method Breakdown section rendered");

    scenarioResults["Scenario B (Payments Dashboard & Summary Cards)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SETUP: Provision synthetic tenant, bill, and payment
    // -------------------------------------------------------------------------
    console.log("\n[Setup] Provisioning synthetic test payment");
    const testBed = await prisma.bed.findFirst({
      where: { bedNumber: "A", room: { roomNumber: "101" } },
      include: { room: true },
    });
    targetBedId = testBed!.id;

    const member = await prisma.member.create({
      data: {
        fullName: "Rahul S. Nayak",
        phone: "9876543210",
        email: "rahul.nayak@test.com",
        idProofType: "Aadhaar",
        idProofNumber: "888877776666",
        emergencyContactName: "Sanjay Nayak",
        emergencyContactRelation: "Brother",
        emergencyContactPhone: "9876543211",
        status: MemberStatus.ACTIVE,
      },
    });
    syntheticMemberId = member.id;

    const assignment = await prisma.bedAssignment.create({
      data: {
        memberId: syntheticMemberId,
        bedId: targetBedId,
        startDate: new Date("2026-11-01"),
        agreedMonthlyRent: 7500.0,
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    syntheticAssignmentId = assignment.id;
    await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.OCCUPIED } });

    const rent = await prisma.rentRecord.create({
      data: {
        memberId: syntheticMemberId,
        bedAssignmentId: syntheticAssignmentId,
        billingPeriod: "2026-11",
        dueDate: new Date("2026-11-05"),
        baseRent: 7500.0,
        totalDue: 7500.0,
        amountPaid: 3500.0,
        status: "PARTIALLY_PAID",
      },
    });
    syntheticRentId = rent.id;

    const paymentRec = await prisma.payment.create({
      data: {
        rentRecordId: syntheticRentId,
        memberId: syntheticMemberId,
        amount: 3500.0,
        paymentDate: new Date("2026-11-04"),
        paymentMethod: "UPI",
        transactionReference: "UPI-E2E-REF-9999",
        recordedByUserId: 1,
        notes: "Browser E2E test payment entry",
      },
    });
    syntheticPaymentId = paymentRec.id;
    logPass(`Created synthetic payment ID #${syntheticPaymentId} (₹3,500 via UPI)`);

    // -------------------------------------------------------------------------
    // SCENARIO C: Table Directory & Search/Filters
    // -------------------------------------------------------------------------
    console.log("\n[Scenario C] Table Directory & Search/Filters");
    logStep("Reloading /payments to display newly logged transaction...");
    await page.reload({ waitUntil: "networkidle" });

    await page.waitForSelector(`text=Rahul S. Nayak`);
    logPass("Member Rahul S. Nayak displayed in payments table");

    await page.waitForSelector("td span:has-text('COMPLETED')");
    logPass("Initial payment status COMPLETED verified");

    // Search by member name
    logStep("Testing search filter...");
    await page.fill('input[placeholder*="Search by member"]', "Rahul");
    await page.waitForTimeout(300);
    const searchMatch = await page.locator("text=Rahul S. Nayak").isVisible();
    if (!searchMatch) throw new Error("Search filter failed to match member name");
    logPass("Search filter successfully matched member name");

    // Clear search
    await page.fill('input[placeholder*="Search by member"]', "");
    await page.waitForTimeout(200);

    scenarioResults["Scenario C (Table Directory & Search/Filters)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO D: Payment Details Dialog & Dedicated Page Route
    // -------------------------------------------------------------------------
    console.log("\n[Scenario D] Payment Details Dialog & Route");
    logStep("Clicking 'View Details' action...");
    await page.click('button[title="View Payment Details"]');

    await page.waitForSelector("text=Payment Transaction #");
    logPass("PaymentDetailsDialog opened successfully");

    const dialogContent = await page.textContent("body");
    if (!dialogContent?.includes("Rahul S. Nayak") || !dialogContent?.includes("UPI-E2E-REF-9999")) {
      throw new Error("PaymentDetailsDialog missing member or reference details");
    }
    logPass("Payment details dialog shows member and transaction reference");

    logStep("Closing dialog...");
    await page.click('button:has-text("Close")');
    await page.waitForTimeout(300);

    // Direct page navigation
    logStep(`Navigating directly to /payments/${syntheticPaymentId}...`);
    await page.goto(`${BASE_URL}/payments/${syntheticPaymentId}`, { waitUntil: "networkidle" });
    await page.waitForSelector("text=Associated Rent Bill");
    logPass("Dedicated /payments/:id page successfully rendered with rent bill association");

    // Return to payments
    await page.click('text=Back to Payments Center');
    await page.waitForURL(`${BASE_URL}/payments`);
    logPass("Returned to /payments main directory");

    scenarioResults["Scenario D (Payment Details Dialog & Route)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO E: Official PDF Receipt Download
    // -------------------------------------------------------------------------
    console.log("\n[Scenario E] Official PDF Receipt Download");
    logStep("Triggering official PDF receipt download...");

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.click('button[title="Download Official Receipt PDF"]'),
    ]);

    const suggestedFilename = download.suggestedFilename();
    if (!suggestedFilename.endsWith(".pdf") || !suggestedFilename.includes(String(syntheticPaymentId))) {
      throw new Error(`Unexpected download filename: ${suggestedFilename}`);
    }
    logPass(`Official receipt PDF downloaded successfully: ${suggestedFilename}`);

    scenarioResults["Scenario E (Official PDF Receipt Download)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO F: Controlled Payment Reversal Modal & Status Update
    // -------------------------------------------------------------------------
    console.log("\n[Scenario F] Controlled Reversal Modal & Status Update");
    logStep("Opening Reverse Payment dialog...");
    await page.click('button[title="Reverse Payment (Owner Only)"]');

    await page.waitForSelector("text=Reverse Payment Transaction");
    logPass("ReversePaymentDialog opened with warning banner");

    logStep("Filling mandatory reversal reason...");
    await page.fill('textarea[placeholder*="Bounced cheque"]', "Client duplicate entry cancelled by owner");

    logStep("Checking confirmation checkbox...");
    await page.check('input[type="checkbox"]');

    logStep("Submitting reversal...");
    await page.click('button:has-text("Confirm Payment Reversal")');

    await page.waitForSelector("text=reversed successfully", { timeout: 10000 });
    logPass("Success toast alert displayed confirming reversal");

    // Verify row status is updated to REVERSED
    await page.waitForSelector("td span:has-text('REVERSED')");
    logPass("Transaction row badge updated to REVERSED with reason");

    // Verify receipt download button is no longer present for reversed payment
    const receiptBtnVisible = await page.locator('button[title="Download Official Receipt PDF"]').isVisible();
    if (receiptBtnVisible) {
      throw new Error("Receipt download button should be hidden for reversed payments");
    }
    logPass("Receipt download button properly disabled/hidden for reversed payment");

    scenarioResults["Scenario F (Controlled Reversal Modal & Status Update)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO G: CSV Export Generation
    // -------------------------------------------------------------------------
    console.log("\n[Scenario G] CSV Export Generation");
    logStep("Triggering Export CSV action...");

    const [csvDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.click('button:has-text("Export CSV")'),
    ]);

    const csvFilename = csvDownload.suggestedFilename();
    if (!csvFilename.endsWith(".csv") || !csvFilename.startsWith("staynest-payments-")) {
      throw new Error(`Unexpected CSV export filename: ${csvFilename}`);
    }
    logPass(`Payments CSV exported successfully: ${csvFilename}`);

    scenarioResults["Scenario G (CSV Export Generation)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO H: Mobile Responsiveness
    // -------------------------------------------------------------------------
    console.log("\n[Scenario H] Mobile Responsiveness (375x667 Viewport)");
    logStep("Resizing viewport to mobile iPhone SE dimensions...");
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(300);

    const mobileMenuBtn = await page.locator('button[aria-label="Toggle navigation menu"]').isVisible();
    if (!mobileMenuBtn) {
      throw new Error("Mobile navigation menu toggle button not visible on small viewport");
    }
    logPass("Mobile topbar and hamburger menu toggle visible");

    const paymentsHeaderMobile = await page.locator("text=Payments Center").isVisible();
    if (!paymentsHeaderMobile) {
      throw new Error("Payments Center header not visible on mobile");
    }
    logPass("Payments Center content correctly rendered on mobile");

    // Restore desktop viewport
    await page.setViewportSize({ width: 1280, height: 800 });

    scenarioResults["Scenario H (Mobile Responsiveness)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO I: Pristine Database Cleanup
    // -------------------------------------------------------------------------
    console.log("\n[Scenario I] Pristine Database Cleanup");
    logStep("Executing database teardown...");

    if (syntheticPaymentId) {
      await prisma.payment.deleteMany({ where: { id: syntheticPaymentId } });
    }
    if (syntheticRentId) {
      await prisma.rentRecord.deleteMany({ where: { id: syntheticRentId } });
    }
    if (syntheticAssignmentId) {
      await prisma.bedAssignment.deleteMany({ where: { id: syntheticAssignmentId } });
    }
    if (syntheticMemberId) {
      await prisma.member.deleteMany({ where: { id: syntheticMemberId } });
    }
    await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.AVAILABLE } });

    const remMembers = await prisma.member.count();
    const remAssignments = await prisma.bedAssignment.count();
    const remRent = await prisma.rentRecord.count();
    const remPayments = await prisma.payment.count();
    const availBeds = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });

    if (remMembers !== 0 || remAssignments !== 0 || remRent !== 0 || remPayments !== 0 || availBeds !== 128) {
      throw new Error(`Database not pristine after teardown: ${remMembers} members, ${availBeds} available beds`);
    }

    logPass("Database confirmed 100% pristine: 0 members, 0 bills, 0 payments, 128 available beds");
    scenarioResults["Scenario I (Pristine Database Cleanup)"] = "PASSED";

  } catch (err: any) {
    console.error("\n❌ Browser automation error:", err.message);
    throw err;
  } finally {
    try {
      if (syntheticPaymentId) await prisma.payment.deleteMany({ where: { id: syntheticPaymentId } });
      if (syntheticRentId) await prisma.rentRecord.deleteMany({ where: { id: syntheticRentId } });
      if (syntheticAssignmentId) await prisma.bedAssignment.deleteMany({ where: { id: syntheticAssignmentId } });
      if (syntheticMemberId) await prisma.member.deleteMany({ where: { id: syntheticMemberId } });
      await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.AVAILABLE } });
    } catch {
      // Ignored
    }

    if (page) await page.close().catch(() => {});
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    if (server) {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    }
  }

  console.log("\n==================================================================");
  console.log("  PLAYWRIGHT BROWSER E2E TEST SUMMARY (PHASE 7E)");
  console.log("==================================================================");
  let allPassed = true;
  for (const [name, status] of Object.entries(scenarioResults)) {
    const icon = status === "PASSED" ? "✓" : "✗";
    console.log(`  ${icon} ${name}: ${status}`);
    if (status !== "PASSED") allPassed = false;
  }
  console.log("==================================================================\n");

  if (!allPassed) {
    process.exit(1);
  }
}

runBrowserAudit().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
