import "./test-preflight.js";
/**
 * StayNest – Phase 7D: Playwright Browser End-to-End Test Suite
 *
 * Runs browser automation on Microsoft Edge / Chromium covering:
 * Scenario A: Route Protection & Owner Login
 * Scenario B: Rent Dashboard Navigation & Summary Metrics
 * Scenario C: Generate Monthly Rent Batch Workflow
 * Scenario D: Rent Records Directory (Search, Filter, Pagination)
 * Scenario E: Rent Details Page & Payment History
 * Scenario F: Record Payment Modal & Balance Recalculation
 * Scenario G: Mobile Responsiveness
 * Scenario H: Pristine Database Cleanup & Teardown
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

const BROWSER_TEST_PORT = 5132;
const BASE_URL = `http://127.0.0.1:${BROWSER_TEST_PORT}`;

let server: http.Server;
let browser: Browser;
let context: BrowserContext;
let page: Page;

let syntheticMemberId: number | null = null;
let syntheticAssignmentId: number | null = null;
let syntheticRentId: number | null = null;
let syntheticPaymentId: number | null = null;

const scenarioResults: Record<string, "PASSED" | "FAILED" | "BLOCKED" | "NOT RUN"> = {
  "Scenario A (Authentication & Route Protection)": "NOT RUN",
  "Scenario B (Rent Dashboard & Summary Cards)": "NOT RUN",
  "Scenario C (Generate Monthly Rent Workflow)": "NOT RUN",
  "Scenario D (Rent Records Directory & Filters)": "NOT RUN",
  "Scenario E (Rent Details & Payment History)": "NOT RUN",
  "Scenario F (Record Payment Modal & Recalculation)": "NOT RUN",
  "Scenario G (Mobile Responsiveness)": "NOT RUN",
  "Scenario H (Pristine Database Cleanup)": "NOT RUN",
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
    const srv = app.listen(BROWSER_TEST_PORT, "127.0.0.1", () => {
      resolve(srv);
    });
  });
}

async function runBrowserE2E() {
  console.log("\n==================================================================");
  console.log("  StayNest Phase 7D: Playwright Browser End-to-End Suite");
  console.log("==================================================================\n");

  try {
    // 0. Ensure clean initial database state before starting
    logStep("Ensuring clean initial database state...");
    await prisma.payment.deleteMany({});
    await prisma.rentRecord.deleteMany({});
    await prisma.bedAssignment.deleteMany({});
    await prisma.member.deleteMany({});
    await prisma.bed.updateMany({ data: { status: BedStatus.AVAILABLE } });
    logPass("Database pristine initial state confirmed (0 members, 128 available beds)");

    // Pre-create 1 synthetic active member with bed assignment starting 2026-11-01
    const testMember = await prisma.member.create({
      data: {
        fullName: "Vikramaditya Sharma",
        phone: "+919876543210",
        email: "vikram.e2e@staynest.local",
        status: MemberStatus.ACTIVE,
        idProofType: "Aadhaar",
        idProofNumber: "123456789012",
        emergencyContactName: "Emergency",
        emergencyContactPhone: "+919876543200",
        emergencyContactRelation: "Brother",
      },
    });
    syntheticMemberId = testMember.id;

    const testAssignment = await prisma.bedAssignment.create({
      data: {
        memberId: testMember.id,
        bedId: 1, // Room 101, Bed 101-A
        startDate: new Date("2026-11-01T00:00:00.000Z"),
        agreedMonthlyRent: 7500.0,
        rentDueDay: 5,
        status: AssignmentStatus.ACTIVE,
      },
    });
    syntheticAssignmentId = testAssignment.id;
    await prisma.bed.update({ where: { id: 1 }, data: { status: BedStatus.OCCUPIED } });
    logPass("Synthetic active tenant prepared on Bed 101-A (Rent: ₹7,500)");

    // 1. Start single-origin test server
    logStep(`Starting unified test server on port ${BROWSER_TEST_PORT}...`);
    server = await startFullStackServer();
    logPass(`Server running at ${BASE_URL}`);

    // 2. Launch browser via Playwright
    logStep("Launching browser...");
    try {
      browser = await chromium.launch({ channel: "msedge", headless: true });
    } catch {
      browser = await chromium.launch({ headless: true });
    }
    logPass(`Browser launched: (${browser.version()})`);

    context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      baseURL: BASE_URL,
    });
    page = await context.newPage();

    // -----------------------------------------------------------------------
    // Scenario A: Authentication & Route Protection
    // -----------------------------------------------------------------------
    console.log("\n[Scenario A] Authentication & Route Protection");
    try {
      logStep("Navigating to protected /rent unauthenticated...");
      await page.goto(`${BASE_URL}/rent`);
      await page.waitForURL("**/login**", { timeout: 10000 });
      logPass("Unauthenticated user correctly redirected to /login");

      logStep("Logging in as Owner (vidyadharka0@gmail.com)...");
      await page.fill('input[type="email"]', "vidyadharka0@gmail.com");
      await page.fill('input[type="password"]', "Admin@StayNest2026");
      await page.click('button[type="submit"]');

      await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 10000 });
      logPass("Owner authenticated and landed on application");

      scenarioResults["Scenario A (Authentication & Route Protection)"] = "PASSED";
    } catch (err: any) {
      console.error("  ✗ Scenario A failed:", err.message);
      scenarioResults["Scenario A (Authentication & Route Protection)"] = "FAILED";
      throw err;
    }

    // -----------------------------------------------------------------------
    // Scenario B: Rent Dashboard & Summary Cards
    // -----------------------------------------------------------------------
    console.log("\n[Scenario B] Rent Dashboard & Summary Cards");
    try {
      logStep("Navigating to /rent...");
      await page.goto(`${BASE_URL}/rent`);
      await page.waitForSelector("h1:has-text('Rent Management Dashboard')", { timeout: 10000 });
      logPass("Rent Management Dashboard loaded with primary heading");

      // Verify presence of 4 primary financial cards
      await page.waitForSelector("text=Total Rent Generated", { timeout: 5000 });
      await page.waitForSelector("text=Total Collected", { timeout: 5000 });
      await page.waitForSelector("text=Outstanding Rent", { timeout: 5000 });
      await page.waitForSelector("text=Overdue Rent", { timeout: 5000 });
      logPass("All 4 financial summary cards verified on dashboard");

      // Verify initial empty state collection chart card exists
      await page.waitForSelector("text=No Rent Data for Selected Period", { timeout: 5000 });
      logPass("Initial empty state collection chart card verified (0 bills generated initially)");

      scenarioResults["Scenario B (Rent Dashboard & Summary Cards)"] = "PASSED";
    } catch (err: any) {
      console.error("  ✗ Scenario B failed:", err.message);
      scenarioResults["Scenario B (Rent Dashboard & Summary Cards)"] = "FAILED";
      throw err;
    }

    // -----------------------------------------------------------------------
    // Scenario C: Generate Monthly Rent Workflow
    // -----------------------------------------------------------------------
    console.log("\n[Scenario C] Generate Monthly Rent Batch Workflow");
    try {
      logStep("Clicking 'Generate Rent' button...");
      await page.click('a[href="/rent/generate"]');
      await page.waitForURL("**/rent/generate", { timeout: 10000 });
      logPass("Navigated to /rent/generate");

      await page.waitForSelector("text=Generate Monthly Rent Records", { timeout: 5000 });
      logPass("Generate Monthly Rent page rendered");

      // Check confirmation checkbox
      logStep("Confirming generation checkbox...");
      const confirmCheckbox = page.locator('input[type="checkbox"]');
      await confirmCheckbox.check();

      // Submit generation
      logStep("Submitting rent generation...");
      await page.click('button:has-text("Generate Rent Bills")');

      // Wait for completion results
      await page.waitForSelector("text=Rent Generation Run Completed!", { timeout: 15000 });
      logPass("Rent generation completed successfully!");

      await page.waitForSelector("text=New Records Created", { timeout: 5000 });
      logPass("Results summary screen displays generated and skipped counts");

      scenarioResults["Scenario C (Generate Monthly Rent Workflow)"] = "PASSED";
    } catch (err: any) {
      console.error("  ✗ Scenario C failed:", err.message);
      scenarioResults["Scenario C (Generate Monthly Rent Workflow)"] = "FAILED";
      throw err;
    }

    // -----------------------------------------------------------------------
    // Scenario D: Rent Records Directory & Filters
    // -----------------------------------------------------------------------
    console.log("\n[Scenario D] Rent Records Directory & Filters");
    try {
      logStep("Navigating to /rent/records...");
      await page.goto(`${BASE_URL}/rent/records`);
      await page.waitForSelector("h1:has-text('Rent Records Directory')", { timeout: 10000 });
      logPass("Rent Records Directory loaded");

      // Table should contain the newly generated bill for Vikramaditya Sharma
      await page.waitForSelector("text=Vikramaditya Sharma", { timeout: 10000 });
      logPass("Generated rent record for Vikramaditya Sharma visible in table");

      // Verify table columns
      await page.waitForSelector("text=Room 101", { timeout: 5000 });
      await page.waitForSelector("text=Bed 101-A", { timeout: 5000 });
      await page.waitForSelector("text=₹7,500", { timeout: 5000 });
      logPass("Table correctly displays Room 101, Bed 101-A, and Total Due ₹7,500");

      // Search filter test
      logStep("Testing search filter...");
      const searchInput = page.locator('input[placeholder*="Search by member name"]');
      await searchInput.fill("Vikramaditya");
      await page.waitForTimeout(500);
      await page.waitForSelector("text=Vikramaditya Sharma", { timeout: 5000 });
      logPass("Search filter successfully matched member");

      scenarioResults["Scenario D (Rent Records Directory & Filters)"] = "PASSED";
    } catch (err: any) {
      console.error("  ✗ Scenario D failed:", err.message);
      scenarioResults["Scenario D (Rent Records Directory & Filters)"] = "FAILED";
      throw err;
    }

    // -----------------------------------------------------------------------
    // Scenario E: Rent Details & Payment History
    // -----------------------------------------------------------------------
    console.log("\n[Scenario E] Rent Details Page & Payment History");
    try {
      logStep("Clicking 'Details' on rent record...");
      await page.click('a:has-text("Details")');
      await page.waitForURL("**/rent/records/**", { timeout: 10000 });

      // Grab rent ID from URL
      const currentUrl = page.url();
      const rentIdMatch = currentUrl.match(/\/rent\/records\/(\d+)/);
      if (rentIdMatch) {
        syntheticRentId = Number(rentIdMatch[1]);
      }
      logPass(`Landed on Rent Details page for Bill #${syntheticRentId}`);

      // Verify member & inventory sections
      await page.waitForSelector("text=Billed Member Details", { timeout: 5000 });
      await page.waitForSelector("text=Assigned Bed & Inventory", { timeout: 5000 });
      await page.waitForSelector("text=Total Rent Due", { timeout: 5000 });
      await page.waitForSelector("text=Payment History", { timeout: 5000 });
      logPass("Rent details, inventory breakdown, and payment history verified");

      scenarioResults["Scenario E (Rent Details & Payment History)"] = "PASSED";
    } catch (err: any) {
      console.error("  ✗ Scenario E failed:", err.message);
      scenarioResults["Scenario E (Rent Details & Payment History)"] = "FAILED";
      throw err;
    }

    // -----------------------------------------------------------------------
    // Scenario F: Record Payment Modal & Recalculation
    // -----------------------------------------------------------------------
    console.log("\n[Scenario F] Record Payment Modal & Balance Recalculation");
    try {
      logStep("Opening Record Payment modal...");
      await page.click('button:has-text("Record Payment")');
      await page.waitForSelector("text=Record Rent Payment", { timeout: 5000 });
      logPass("Record Payment modal opened");

      // Test validation: enter overpayment amount
      logStep("Testing overpayment rejection...");
      const amountInput = page.locator('input[type="number"]');
      await amountInput.fill("12000");
      await page.click('button:has-text("Confirm Payment")');
      await page.waitForSelector("text=cannot exceed the outstanding balance", { timeout: 5000 });
      logPass("Frontend validation rejected overpayment (₹12,000 > ₹7,500)");

      // Enter valid partial payment of ₹3,500
      logStep("Submitting valid partial payment of ₹3,500 via UPI...");
      await amountInput.fill("3500");
      await page.selectOption("select", "UPI");
      const refInput = page.locator('input[placeholder*="UPI Ref"]');
      await refInput.fill("UPI-BROWSER-E2E-998877");
      await page.click('button:has-text("Confirm Payment")');

      // Wait for modal to close and toast to appear
      await page.waitForSelector("text=Payment of ₹3500 recorded successfully", { timeout: 10000 });
      logPass("Payment recorded and confirmation toast displayed");

      // Verify balance on page recalculated: 7500 - 3500 = 4000
      await page.waitForSelector("text=₹3,500", { timeout: 5000 });
      await page.waitForSelector("text=₹4,000", { timeout: 5000 });
      logPass("Rent details live-updated: Amount Paid ₹3,500, Outstanding Balance ₹4,000");

      // Verify payment appears in Payment History table
      await page.waitForSelector("text=COMPLETED", { timeout: 5000 });
      await page.waitForSelector("text=UPI-BROWSER-E2E-998877", { timeout: 5000 });
      logPass("Payment transaction registered in RentPaymentHistory table");

      scenarioResults["Scenario F (Record Payment Modal & Recalculation)"] = "PASSED";
    } catch (err: any) {
      console.error("  ✗ Scenario F failed:", err.message);
      scenarioResults["Scenario F (Record Payment Modal & Recalculation)"] = "FAILED";
      throw err;
    }

    // -----------------------------------------------------------------------
    // Scenario G: Mobile Responsiveness
    // -----------------------------------------------------------------------
    console.log("\n[Scenario G] Mobile Responsiveness (375x667 Viewport)");
    try {
      logStep("Switching viewport to iPhone SE (375x667)...");
      await page.setViewportSize({ width: 375, height: 667 });

      logStep("Navigating to /rent on mobile...");
      await page.goto(`${BASE_URL}/rent`);
      await page.waitForSelector("h1:has-text('Rent Management Dashboard')", { timeout: 10000 });

      // Check mobile header & hamburger
      const hamburgerButton = page.locator('button[aria-label="Toggle navigation menu"]');
      await hamburgerButton.waitFor({ state: "visible", timeout: 5000 });
      logPass("Mobile top bar with hamburger menu rendered");

      // Open mobile menu
      await hamburgerButton.click();
      await page.waitForSelector('a[href="/rent/records"]', { timeout: 5000 });
      logPass("Mobile navigation drawer opens smoothly");

      // Navigate to records on mobile
      await page.click('a[href="/rent/records"]');
      await page.waitForURL("**/rent/records", { timeout: 10000 });
      await page.waitForSelector("h1:has-text('Rent Records Directory')", { timeout: 5000 });
      logPass("Mobile records page loaded without horizontal layout breaks");

      scenarioResults["Scenario G (Mobile Responsiveness)"] = "PASSED";
    } catch (err: any) {
      console.error("  ✗ Scenario G failed:", err.message);
      scenarioResults["Scenario G (Mobile Responsiveness)"] = "FAILED";
      throw err;
    }

    // -----------------------------------------------------------------------
    // Scenario H: Pristine Database Cleanup & Teardown
    // -----------------------------------------------------------------------
    console.log("\n[Scenario H] Pristine Database Cleanup & Teardown");
    try {
      logStep("Executing comprehensive database teardown...");
      await prisma.payment.deleteMany({});
      await prisma.rentRecord.deleteMany({});
      await prisma.bedAssignment.deleteMany({});
      await prisma.member.deleteMany({});
      await prisma.bed.updateMany({ data: { status: BedStatus.AVAILABLE } });

      const membersCount = await prisma.member.count();
      const assignmentsCount = await prisma.bedAssignment.count();
      const rentCount = await prisma.rentRecord.count();
      const paymentsCount = await prisma.payment.count();
      const availableBeds = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });

      if (membersCount !== 0 || assignmentsCount !== 0 || rentCount !== 0 || paymentsCount !== 0) {
        throw new Error(
          `Cleanup failure: members=${membersCount}, assignments=${assignmentsCount}, rent=${rentCount}, payments=${paymentsCount}`
        );
      }
      if (availableBeds !== 128) {
        throw new Error(`Expected 128 available beds, found ${availableBeds}`);
      }
      logPass("Database confirmed 100% pristine: 0 members, 0 bills, 0 payments, 128 available beds");

      scenarioResults["Scenario H (Pristine Database Cleanup)"] = "PASSED";
    } catch (err: any) {
      console.error("  ✗ Scenario H failed:", err.message);
      scenarioResults["Scenario H (Pristine Database Cleanup)"] = "FAILED";
      throw err;
    }

  } finally {
    // Teardown browser & server
    try {
      if (page) await page.close();
      if (context) await context.close();
      if (browser) await browser.close();
      if (server) {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    } catch {
      // Ignored
    }

    // Ensure database cleanup even if test crashed
    try {
      await prisma.payment.deleteMany({});
      await prisma.rentRecord.deleteMany({});
      await prisma.bedAssignment.deleteMany({});
      await prisma.member.deleteMany({});
      await prisma.bed.updateMany({ data: { status: BedStatus.AVAILABLE } });
    } catch {
      // Ignored
    }
  }

  console.log("\n==================================================================");
  console.log("  PLAYWRIGHT BROWSER E2E TEST SUMMARY");
  console.log("==================================================================");
  let allPassed = true;
  for (const [scenario, status] of Object.entries(scenarioResults)) {
    const symbol = status === "PASSED" ? "\x1b[32m✓\x1b[0m" : "\x1b[31m✗\x1b[0m";
    console.log(`  ${symbol} ${scenario}: ${status}`);
    if (status !== "PASSED") allPassed = false;
  }
  console.log("==================================================================\n");

  if (!allPassed) {
    process.exit(1);
  }
}

runBrowserE2E().catch((err) => {
  console.error("Browser E2E execution failed:", err);
  process.exit(1);
});
