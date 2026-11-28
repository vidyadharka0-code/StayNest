import "./test-preflight.js";
/**
 * StayNest – Phase 7F: Playwright Browser End-to-End Test Suite
 *
 * Runs browser automation covering:
 * Scenario A: Route Protection & Owner Login
 * Scenario B: Complaints Dashboard & KPI Summary Cards
 * Scenario C: Provision Test Complaint & Directory Listing
 * Scenario D: Search & Filter Verification in Directory
 * Scenario E: Complaint Details Dialog & Dedicated Page Route
 * Scenario F: Controlled Status Update & Timeline Progression
 * Scenario G: Register Complaint Dialog (Owner Action)
 * Scenario H: Maintenance Overview Tracker View
 * Scenario I: Mobile Responsiveness (375x667 Viewport)
 * Scenario J: Pristine Database Cleanup & Teardown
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
import {
  BedStatus,
  MemberStatus,
  AssignmentStatus,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
} from "@prisma/client";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

const BROWSER_TEST_PORT = 5134;
const BASE_URL = `http://127.0.0.1:${BROWSER_TEST_PORT}`;

let server: http.Server;
let browser: Browser;
let context: BrowserContext;
let page: Page;

let syntheticMemberId: number | null = null;
let syntheticAssignmentId: number | null = null;
let syntheticComplaintId: number | null = null;
let targetBedId: number = 1;
let targetRoomId: number = 1;

const scenarioResults: Record<string, "PASSED" | "FAILED" | "BLOCKED" | "NOT RUN"> = {
  "Scenario A (Authentication & Route Protection)": "NOT RUN",
  "Scenario B (Complaints Dashboard & KPI Summary Cards)": "NOT RUN",
  "Scenario C (Table Directory & Record Listing)": "NOT RUN",
  "Scenario D (Search & Filter Verification)": "NOT RUN",
  "Scenario E (Complaint Details Dialog & Dedicated Page Route)": "NOT RUN",
  "Scenario F (Controlled Status Update & Timeline Progression)": "NOT RUN",
  "Scenario G (Register Complaint Dialog Flow)": "NOT RUN",
  "Scenario H (Maintenance Overview Tracker View)": "NOT RUN",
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

async function runBrowserAudit() {
  console.log("==================================================================");
  console.log("  StayNest: Phase 7F Playwright Browser E2E Test Suite");
  console.log("==================================================================\n");

  server = await startFullStackServer();
  console.log(`✓ Full-stack test server active at ${BASE_URL}\n`);

  browser = await chromium.launch({
    channel: "msedge",
    headless: true,
  });

  context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });

  page = await context.newPage();

  try {
    // -------------------------------------------------------------------------
    // SCENARIO A: Authentication & Route Protection
    // -------------------------------------------------------------------------
    console.log("[Scenario A] Route Protection & Owner Login");
    logStep("Navigating to /complaints unauthenticated...");
    await page.goto(`${BASE_URL}/complaints`, { waitUntil: "networkidle" });

    if (page.url().includes("/login")) {
      logPass("Unauthenticated request redirected to /login");
    } else {
      throw new Error(`Expected redirect to /login, got ${page.url()}`);
    }

    logStep("Entering owner credentials...");
    await page.fill('input[type="email"]', "vidyadharka0@gmail.com");
    await page.fill('input[type="password"]', "Admin@StayNest2026");
    await page.click('button[type="submit"]');

    await page.waitForURL(`${BASE_URL}/complaints`, { timeout: 10000 });
    logPass("Successfully logged in and navigated to /complaints");
    scenarioResults["Scenario A (Authentication & Route Protection)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO B: Dashboard & KPI Summary Cards
    // -------------------------------------------------------------------------
    console.log("\n[Scenario B] Complaints Dashboard & KPI Summary Cards");
    const pageHeader = page.locator("h1:has-text('Complaints & Maintenance')");
    await pageHeader.waitFor({ state: "visible", timeout: 8000 });
    logPass("Page header verified: Complaints & Maintenance");

    // Verify summary cards exist
    const summaryCards = ["Total Tickets", "Open", "In Progress", "Resolved", "Urgent / High", "Maintenance"];
    for (const cardLabel of summaryCards) {
      const card = page.locator(`text=${cardLabel}`);
      await card.first().waitFor({ state: "visible", timeout: 5000 });
      logPass(`Summary card visible: ${cardLabel}`);
    }
    scenarioResults["Scenario B (Complaints Dashboard & KPI Summary Cards)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO C: Provision Test Complaint & Directory Listing
    // -------------------------------------------------------------------------
    console.log("\n[Scenario C] Provision Test Complaint & Directory Listing");
    logStep("Seeding test resident, assignment, and complaint...");

    const room101 = await prisma.room.findFirst({ where: { roomNumber: "101" } });
    if (room101) targetRoomId = room101.id;

    const testMember = await prisma.member.create({
      data: {
        fullName: "Rahul Varma (Browser Test)",
        phone: "9876543298",
        email: "rahul.varma@example.com",
        idProofType: "Aadhaar",
        idProofNumber: "987654321098",
        emergencyContactName: "Suresh Varma",
        emergencyContactRelation: "Father",
        emergencyContactPhone: "9876543211",
        status: MemberStatus.ACTIVE,
      },
    });
    syntheticMemberId = testMember.id;

    const testAssignment = await prisma.bedAssignment.create({
      data: {
        memberId: syntheticMemberId,
        bedId: targetBedId,
        agreedMonthlyRent: 9000,
        securityDeposit: 18000,
        rentDueDay: 5,
        startDate: new Date("2026-03-01"),
        status: AssignmentStatus.ACTIVE,
      },
    });
    syntheticAssignmentId = testAssignment.id;

    await prisma.bed.update({
      where: { id: targetBedId },
      data: { status: BedStatus.OCCUPIED },
    });

    const testComplaint = await prisma.complaint.create({
      data: {
        memberId: syntheticMemberId,
        roomId: targetRoomId,
        title: "Ceiling Fan Making Squeaking Noise",
        description: "The ceiling fan in room 101 makes continuous high-pitch noise at speed 3+.",
        category: ComplaintCategory.ELECTRICAL,
        priority: ComplaintPriority.MEDIUM,
        status: ComplaintStatus.OPEN,
        updates: {
          create: {
            comment: "Complaint registered by resident Rahul Varma",
            statusTransition: ComplaintStatus.OPEN,
            authorUserId: 1,
          },
        },
      },
    });
    syntheticComplaintId = testComplaint.id;
    logPass(`Test complaint #${syntheticComplaintId} created in database`);

    // Reload page to display new record
    await page.goto(`${BASE_URL}/complaints`, { waitUntil: "networkidle" });
    await page.waitForSelector("table", { timeout: 8000 });

    const row = page.locator(`text=Ceiling Fan Making Squeaking Noise`);
    await row.first().waitFor({ state: "visible", timeout: 8000 });
    logPass("Test complaint visible in directory table");

    scenarioResults["Scenario C (Table Directory & Record Listing)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO D: Search & Filter Verification
    // -------------------------------------------------------------------------
    console.log("\n[Scenario D] Search & Filter Verification");
    logStep("Searching for 'Ceiling Fan'...");
    const searchInput = page.locator('input[placeholder*="Search by"]');
    await searchInput.fill("Ceiling Fan");
    await page.waitForTimeout(500);

    const matchRow = page.locator(`text=Ceiling Fan Making Squeaking Noise`);
    await matchRow.first().waitFor({ state: "visible", timeout: 5000 });
    logPass("Search filtered table to matching record");

    // Clear search
    await searchInput.fill("");
    await page.waitForTimeout(300);
    logPass("Cleared search input");

    scenarioResults["Scenario D (Search & Filter Verification)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO E: Complaint Details Dialog & Dedicated Page Route
    // -------------------------------------------------------------------------
    console.log("\n[Scenario E] Complaint Details Dialog & Dedicated Page Route");
    logStep("Opening Complaint Details Modal...");
    const viewButton = page.locator('button[title="View Details"]').first();
    await viewButton.click();

    await page.waitForSelector('text=TICKET #', { timeout: 5000 });
    logPass("Complaint Details modal opened successfully");

    const residentText = page.locator("text=Rahul Varma (Browser Test)");
    await residentText.first().waitFor({ state: "visible", timeout: 5000 });
    logPass("Resident info displayed in details modal");

    const descText = page.locator("text=Ceiling fan in room 101 makes continuous high-pitch noise");
    await descText.first().waitFor({ state: "visible", timeout: 5000 });
    logPass("Complaint description displayed in modal");

    // Click link to open dedicated ticket page
    logStep("Navigating to dedicated ticket page...");
    const dedicatedLink = page.locator("text=Open Dedicated Ticket Page");
    await dedicatedLink.click();

    await page.waitForURL(`**/complaints/${syntheticComplaintId}`, { timeout: 8000 });
    logPass(`Dedicated page loaded at /complaints/${syntheticComplaintId}`);

    const dedicatedHeader = page.locator("h1:has-text('Ceiling Fan')");
    await dedicatedHeader.waitFor({ state: "visible" });
    logPass("Dedicated ticket page header and details verified");

    scenarioResults["Scenario E (Complaint Details Dialog & Dedicated Page Route)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO F: Controlled Status Update & Timeline Progression
    // -------------------------------------------------------------------------
    console.log("\n[Scenario F] Controlled Status Update & Timeline Progression");
    logStep("Updating status from OPEN to IN_PROGRESS...");

    const statusSelect = page.locator("select").first();
    await statusSelect.selectOption("IN_PROGRESS");

    const notesInput = page.locator('textarea[placeholder*="Record technician"]');
    await notesInput.fill("Electrician Manoj scheduled to inspect motor bearings.");

    const updateBtn = page.locator('button:has-text("Post Update")');
    await updateBtn.click();

    await page.waitForSelector("text=Complaint status updated successfully!", { timeout: 8000 });
    logPass("Status updated to IN_PROGRESS with success notification");

    // Verify timeline entry added
    const timelineEntry = page.locator("text=Electrician Manoj scheduled to inspect motor bearings.");
    await timelineEntry.first().waitFor({ state: "visible", timeout: 5000 });
    logPass("Audit timeline reflects the new status transition note");

    scenarioResults["Scenario F (Controlled Status Update & Timeline Progression)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO G: Verify Complaint Registration is Member-Only (Absent from Owner UI)
    // -------------------------------------------------------------------------
    console.log("\n[Scenario G] Verify Complaint Registration is Member-Only (Absent from Owner UI)");
    logStep("Navigating back to /complaints...");
    await page.goto(`${BASE_URL}/complaints`, { waitUntil: "networkidle" });

    logStep("Verifying 'Register Complaint' button is absent from Owner interface...");
    const registerBtn = page.locator('button:has-text("Register Complaint")');
    const registerBtnCount = await registerBtn.count();
    if (registerBtnCount > 0) {
      throw new Error("Register Complaint button must not exist in Owner UI (member-driven workflow)");
    }
    logPass("Verified 'Register Complaint' button is absent from Owner UI (members submit via Member Portal)");

    scenarioResults["Scenario G (Register Complaint Dialog Flow)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO H: Maintenance Overview Tracker View
    // -------------------------------------------------------------------------
    console.log("\n[Scenario H] Maintenance Overview Tracker View");
    logStep("Switching to 'Maintenance Tracker' tab...");
    const maintenanceTab = page.locator('button:has-text("Maintenance Tracker")');
    await maintenanceTab.click();

    await page.waitForSelector("text=Active Maintenance Work Orders", { timeout: 5000 });
    logPass("Maintenance Tracker view active");

    const categories = ["Plumbing", "Electrical", "Wi-Fi & Internet", "Housekeeping & Cleaning", "Carpentry & Furniture"];
    for (const cat of categories) {
      const el = page.locator(`text=${cat}`);
      await el.first().waitFor({ state: "visible", timeout: 5000 });
      logPass(`Maintenance category card visible: ${cat}`);
    }

    scenarioResults["Scenario H (Maintenance Overview Tracker View)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO I: Mobile Responsiveness (375x667 Viewport)
    // -------------------------------------------------------------------------
    console.log("\n[Scenario I] Mobile Responsiveness (375x667 Viewport)");
    logStep("Switching viewport to 375x667 (iPhone SE)...");
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`${BASE_URL}/complaints`, { waitUntil: "networkidle" });

    // Verify mobile hamburger menu exists
    const menuBtn = page.locator('button[aria-label="Toggle navigation menu"]');
    await menuBtn.waitFor({ state: "visible", timeout: 5000 });
    logPass("Mobile menu button visible");

    // Click menu to toggle navigation drawer
    await menuBtn.click();
    const complaintsNavItem = page.locator('a:has-text("Complaints")');
    await complaintsNavItem.first().waitFor({ state: "visible", timeout: 5000 });
    logPass("Mobile navigation drawer slides open with Complaints item");

    // Reset viewport to desktop
    await page.setViewportSize({ width: 1280, height: 800 });

    scenarioResults["Scenario I (Mobile Responsiveness 375x667)"] = "PASSED";

    // -------------------------------------------------------------------------
    // SCENARIO J: Pristine Database Cleanup & Teardown
    // -------------------------------------------------------------------------
    console.log("\n[Scenario J] Pristine Database Cleanup & Teardown");
    logStep("Cleaning up synthetic test records...");

    if (syntheticComplaintId) {
      await prisma.notification.deleteMany({
        where: { actionUrl: `/complaints/${syntheticComplaintId}` },
      });
      await prisma.complaintUpdate.deleteMany({ where: { complaintId: syntheticComplaintId } });
      await prisma.complaint.deleteMany({ where: { id: syntheticComplaintId } });
    }
    if (syntheticAssignmentId) {
      await prisma.bedAssignment.deleteMany({ where: { id: syntheticAssignmentId } });
    }
    if (syntheticMemberId) {
      await prisma.member.deleteMany({ where: { id: syntheticMemberId } });
    }
    await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.AVAILABLE } });

    const remainingComplaints = await prisma.complaint.count();
    const remainingUpdates = await prisma.complaintUpdate.count();
    const remainingMembers = await prisma.member.count();
    const remainingAssignments = await prisma.bedAssignment.count();
    const availableBeds = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });

    if (
      remainingComplaints === 0 &&
      remainingUpdates === 0 &&
      remainingMembers === 0 &&
      remainingAssignments === 0 &&
      availableBeds === 128
    ) {
      logPass("Zero mock records remain in MySQL database; 128 available beds verified");
      scenarioResults["Scenario J (Pristine Database Cleanup & Teardown)"] = "PASSED";
    } else {
      throw new Error("Database state is not clean after browser teardown!");
    }

  } catch (err: any) {
    console.error("\n❌ Browser test scenario failed:", err.message);
  } finally {
    try {
      if (syntheticComplaintId) {
        await prisma.notification.deleteMany({
          where: { actionUrl: `/complaints/${syntheticComplaintId}` },
        });
        await prisma.complaintUpdate.deleteMany({ where: { complaintId: syntheticComplaintId } });
        await prisma.complaint.deleteMany({ where: { id: syntheticComplaintId } });
      }
      if (syntheticAssignmentId) {
        await prisma.bedAssignment.deleteMany({ where: { id: syntheticAssignmentId } });
      }
      if (syntheticMemberId) {
        await prisma.member.deleteMany({ where: { id: syntheticMemberId } });
      }
      await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.AVAILABLE } });
    } catch {
      // Ignored
    }

    if (browser) await browser.close();
    if (server) {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    }
  }

  console.log("\n==================================================================");
  console.log("  PLAYWRIGHT BROWSER AUDIT RESULTS");
  console.log("==================================================================");
  let totalScenarios = 0;
  let passedScenarios = 0;
  for (const [scenario, result] of Object.entries(scenarioResults)) {
    totalScenarios++;
    if (result === "PASSED") {
      passedScenarios++;
      console.log(`  ✓ ${scenario}: PASSED`);
    } else {
      console.log(`  ✗ ${scenario}: ${result}`);
    }
  }
  console.log("==================================================================");
  console.log(`  BROWSER AUDIT: ${passedScenarios}/${totalScenarios} PASSED (${Math.round((passedScenarios / totalScenarios) * 100)}%)\n`);

  if (passedScenarios !== totalScenarios) {
    process.exit(1);
  }
}

runBrowserAudit().catch((err) => {
  console.error("Browser audit execution failed:", err);
  process.exit(1);
});
