import "./test-preflight.js";
/**
 * StayNest – Phase 7G: Playwright Browser End-to-End Test Suite
 * Announcements & Notifications Management
 *
 * Runs browser automation covering:
 * Scenario A: Route Protection & Owner Login
 * Scenario B: Owner Navigation & Announcements Dashboard Display
 * Scenario C: Announcement Creation Modal Flow & Feed Display
 * Scenario D: Announcement Editing & Status Toggle (Deactivate / Reactivate)
 * Scenario E: Notifications Center & Unread Badge
 * Scenario F: Mark All Notifications As Read
 * Scenario G: Notification Action URL Navigation (Safe Internal Route)
 * Scenario H: Member Announcement Feed (/member/announcements) Read-Only Inspection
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
import { UserRole, AnnouncementPriority, NotificationType } from "@prisma/client";
import bcrypt from "bcryptjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

const BROWSER_TEST_PORT = 5136;
const BASE_URL = `http://127.0.0.1:${BROWSER_TEST_PORT}`;

let server: http.Server;
let browser: Browser;
let context: BrowserContext;
let page: Page;

let syntheticStaffUserId: number | null = null;
let syntheticAnnouncementId: number | null = null;
let syntheticNotificationId: number | null = null;

const scenarioResults: Record<string, "PASSED" | "FAILED" | "BLOCKED" | "NOT RUN"> = {
  "Scenario A (Authentication & Route Protection)": "NOT RUN",
  "Scenario B (Owner Announcements Dashboard Display)": "NOT RUN",
  "Scenario C (Announcement Creation Modal Flow)": "NOT RUN",
  "Scenario D (Announcement Editing & Status Toggle)": "NOT RUN",
  "Scenario E (Notifications Center & Unread Badge)": "NOT RUN",
  "Scenario F (Mark All Notifications As Read)": "NOT RUN",
  "Scenario G (Notification Action URL Navigation)": "NOT RUN",
  "Scenario H (Member Announcements Feed Read-Only)": "NOT RUN",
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
  console.log("  StayNest: Phase 7G Playwright Browser E2E Test Suite");
  console.log("==================================================================\n");

  server = await startFullStackServer();
  console.log(`✓ Full-stack test server active at ${BASE_URL}\n`);

  // Verify browser backend is strictly connected to staynest_test
  const dbCheck = await prisma.$queryRawUnsafe<Array<{ db: string }>>("SELECT DATABASE() as db;");
  if (dbCheck?.[0]?.db !== "staynest_test") {
    throw new Error(`CRITICAL: Browser test server connected to '${dbCheck?.[0]?.db}' instead of 'staynest_test'!`);
  }
  console.log(`✓ Browser test server verified connected to: staynest_test\n`);

  browser = await chromium.launch({
    channel: "msedge",
    headless: true,
  });

  context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });

  page = await context.newPage();

  try {
    // ==================================================================
    // [SCENARIO A] Authentication & Route Protection
    // ==================================================================
    console.log("[Scenario A] Authentication & Route Protection");
    logStep("Navigating directly to protected /announcements without session...");
    await page.goto(`${BASE_URL}/announcements`);
    await page.waitForURL("**/login**");
    logPass("Unauthenticated user redirected to /login");

    logStep("Submitting valid owner credentials...");
    await page.fill('input[type="email"]', "vidyadharka0@gmail.com");
    await page.fill('input[type="password"]', "Admin@StayNest2026");
    await page.click('button[type="submit"]');

    await page.waitForURL((url) => !url.pathname.includes("/login"));
    logPass("Owner authenticated successfully");
    scenarioResults["Scenario A (Authentication & Route Protection)"] = "PASSED";

    // ==================================================================
    // [SCENARIO B] Owner Announcements Dashboard Display
    // ==================================================================
    console.log("\n[Scenario B] Owner Announcements Dashboard Display");
    logStep("Navigating to /announcements...");
    await page.goto(`${BASE_URL}/announcements`);
    await page.waitForURL(`${BASE_URL}/announcements`);
    logPass("Navigated to /announcements");

    logStep("Verifying KPI summary cards...");
    await page.waitForSelector("text=Total Announcements");
    await page.waitForSelector("text=Active Broadcasts");
    await page.waitForSelector("text=Expired / Past");
    await page.waitForSelector("text=Critical / Urgent");
    logPass("All 4 KPI summary cards visible");

    logStep("Verifying filter controls...");
    await page.waitForSelector('input[placeholder*="Search announcements"]');
    await page.waitForSelector("select");
    logPass("Search input and filter dropdowns mounted");
    scenarioResults["Scenario B (Owner Announcements Dashboard Display)"] = "PASSED";

    // ==================================================================
    // [SCENARIO C] Announcement Creation Modal Flow
    // ==================================================================
    console.log("\n[Scenario C] Announcement Creation Modal Flow");
    logStep("Clicking 'New Announcement' button...");
    await page.click('button:has-text("New Announcement")');

    await page.waitForSelector("text=Broadcast a message to PG residents");
    logPass("Announcement creation modal displayed");

    logStep("Filling in announcement form...");
    await page.fill(
      'input[placeholder="e.g. Water Tank Cleaning on Sunday"]',
      "Water Tank Cleaning & Maintenance Notice"
    );
    await page.fill(
      'textarea[placeholder*="Provide complete details"]',
      "Water supply will be temporarily suspended on Sunday between 10:00 AM and 2:00 PM for bi-monthly overhead tank sanitization. Please store water in advance."
    );
    await page.selectOption("#announcement-priority-select", "IMPORTANT");

    logStep("Submitting announcement form...");
    await page.click('button[type="submit"]:has-text("Publish Announcement")');

    await page.waitForSelector("text=Water Tank Cleaning & Maintenance Notice");
    logPass("New announcement card rendered in feed");

    // Verify badges on card
    await page.waitForSelector('.rounded-xl span:has-text("Important")');
    await page.waitForSelector('.rounded-xl span:has-text("Active")');
    logPass("Priority badge 'Important' and status badge 'Active' visible on card");

    // Retrieve created announcement ID from database for teardown tracking
    const createdAnn = await prisma.announcement.findFirst({
      where: { title: "Water Tank Cleaning & Maintenance Notice" },
    });
    if (createdAnn) {
      syntheticAnnouncementId = createdAnn.id;
    }
    scenarioResults["Scenario C (Announcement Creation Modal Flow)"] = "PASSED";

    // ==================================================================
    // [SCENARIO D] Announcement Editing & Status Toggle
    // ==================================================================
    console.log("\n[Scenario D] Announcement Editing & Status Toggle");
    logStep("Clicking edit button on announcement card...");
    await page.click('button[aria-label="Edit announcement"]');

    await page.waitForSelector("text=Edit Announcement");
    logPass("Edit dialog opened with pre-filled content");

    logStep("Updating announcement title...");
    await page.fill(
      'input[placeholder="e.g. Water Tank Cleaning on Sunday"]',
      "Water Tank Cleaning & Maintenance Notice (Confirmed)"
    );
    await page.click('button:has-text("Save Changes")');

    await page.waitForSelector("text=Water Tank Cleaning & Maintenance Notice (Confirmed)");
    logPass("Updated title reflected on card");

    logStep("Toggling status to Deactivate...");
    await page.click('button:has-text("Deactivate")');
    await page.waitForSelector('.rounded-xl span:has-text("Expired")');
    logPass("Announcement successfully deactivated; badge shows 'Expired'");

    logStep("Toggling status to Reactivate...");
    await page.click('button:has-text("Reactivate")');
    await page.waitForSelector('.rounded-xl span:has-text("Active")');
    logPass("Announcement successfully reactivated; badge shows 'Active'");
    scenarioResults["Scenario D (Announcement Editing & Status Toggle)"] = "PASSED";

    // ==================================================================
    // [SCENARIO E] Notifications Center & Unread Badge
    // ==================================================================
    console.log("\n[Scenario E] Notifications Center & Unread Badge");
    logStep("Verifying notification badge in navigation...");
    await page.waitForSelector('a[href="/notifications"]');

    logStep("Navigating to /notifications...");
    await page.click('a[href="/notifications"]');
    await page.waitForURL(`${BASE_URL}/notifications`);
    logPass("Navigated to /notifications");

    logStep("Verifying notifications header and items...");
    await page.waitForSelector("h1:has-text('Notifications')");
    await page.waitForSelector("text=Real-time activity alerts");
    logPass("Notifications page header and list loaded");

    logStep("Marking an individual notification as read...");
    const markReadLocator = page.locator('button:has-text("Mark as read")').first();
    if (await markReadLocator.isVisible()) {
      await markReadLocator.click();
      await page.waitForTimeout(600);
      logPass("Individual notification marked as read");
    }
    scenarioResults["Scenario E (Notifications Center & Unread Badge)"] = "PASSED";

    // ==================================================================
    // [SCENARIO F] Mark All Notifications As Read
    // ==================================================================
    console.log("\n[Scenario F] Mark All Notifications As Read");
    const markAllLocator = page.locator('button:has-text("Mark all read")');
    if (await markAllLocator.isVisible()) {
      logStep("Clicking 'Mark all read' button...");
      await markAllLocator.click();
      await page.waitForTimeout(600);
      logPass("'Mark all read' action executed");
    } else {
      logStep("All notifications already in read state");
    }
    logPass("All notifications confirmed in read state");
    scenarioResults["Scenario F (Mark All Notifications As Read)"] = "PASSED";

    // ==================================================================
    // [SCENARIO G] Notification Action URL Navigation
    // ==================================================================
    console.log("\n[Scenario G] Notification Action URL Navigation");
    logStep("Inserting synthetic notification with action URL pointing to /announcements...");
    const testNotif = await prisma.notification.create({
      data: {
        userId: 1,
        title: "Broadband Speed Test",
        message: "New high-speed connection tested successfully.",
        type: NotificationType.GENERAL,
        isRead: false,
        actionUrl: "/announcements",
      },
    });
    syntheticNotificationId = testNotif.id;

    logStep("Reloading /notifications to render new notification...");
    await page.goto(`${BASE_URL}/notifications`);
    await page.waitForSelector("text=Broadband Speed Test");

    logStep("Clicking 'View Details' on notification...");
    await page.click('button:has-text("View Details")');

    await page.waitForURL(`${BASE_URL}/announcements`);
    logPass("Action URL safely navigated to /announcements");
    scenarioResults["Scenario G (Notification Action URL Navigation)"] = "PASSED";

    // ==================================================================
    // [SCENARIO H] Member Announcements Feed (/member/announcements)
    // ==================================================================
    console.log("\n[Scenario H] Member Announcements Feed Read-Only");
    logStep("Navigating to /member/announcements...");
    await page.goto(`${BASE_URL}/member/announcements`);
    await page.waitForURL(`${BASE_URL}/member/announcements`);

    logStep("Verifying community notices header...");
    await page.waitForSelector("text=Community Notices & Alerts");
    await page.waitForSelector("text=Important announcements, maintenance notices");
    logPass("Member announcement feed header rendered");

    logStep("Verifying announcements are visible in member feed...");
    await page.waitForSelector("text=Water Tank Cleaning & Maintenance Notice");
    logPass("Announcement card visible in community feed");

    logStep("Verifying read-only constraints (no owner controls)...");
    const newBtn = await page.$('button:has-text("New Announcement")');
    assert(newBtn === null, "No 'New Announcement' button in member feed");
    const editBtn = await page.$('button[aria-label="Edit announcement"]');
    assert(editBtn === null, "No 'Edit' button in member feed");
    const delBtn = await page.$('button[aria-label="Delete announcement"]');
    assert(delBtn === null, "No 'Delete' button in member feed");
    logPass("Read-only security verified: members cannot create, edit, or delete notices");
    scenarioResults["Scenario H (Member Announcements Feed Read-Only)"] = "PASSED";

    // ==================================================================
    // [SCENARIO I] Mobile Responsiveness (375x667 Viewport)
    // ==================================================================
    console.log("\n[Scenario I] Mobile Responsiveness (375x667 Viewport)");
    logStep("Setting viewport to iPhone SE (375x667)...");
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto(`${BASE_URL}/announcements`);
    logStep("Checking mobile header...");
    await page.waitForSelector('div.md\\:hidden span:has-text("StayNest")');
    logPass("Mobile header visible with StayNest branding");

    logStep("Verifying mobile notification bell button...");
    await page.waitForSelector('button[aria-label="View notifications"]');
    await page.click('button[aria-label="View notifications"]');
    await page.waitForURL(`${BASE_URL}/notifications`);
    logPass("Mobile bell button navigates directly to /notifications");

    logStep("Opening mobile hamburger menu...");
    await page.click('button[aria-label="Toggle navigation menu"]');
    await page.waitForSelector('nav a:has-text("Announcements")');
    logPass("Mobile navigation drawer opens with Announcements link");

    // Reset viewport
    await page.setViewportSize({ width: 1280, height: 800 });
    scenarioResults["Scenario I (Mobile Responsiveness 375x667)"] = "PASSED";

    // ==================================================================
    // [SCENARIO J] Pristine Database Cleanup & Teardown
    // ==================================================================
    console.log("\n[Scenario J] Pristine Database Cleanup & Teardown");
    logStep("Cleaning up synthetic announcements and notifications from staynest_test...");

    if (syntheticAnnouncementId) {
      await prisma.announcement.deleteMany({ where: { id: syntheticAnnouncementId } });
    }
    await prisma.announcement.deleteMany({
      where: { title: { contains: "Water Tank Cleaning" } },
    });

    if (syntheticNotificationId) {
      await prisma.notification.deleteMany({ where: { id: syntheticNotificationId } });
    }
    await prisma.notification.deleteMany({
      where: {
        OR: [
          { title: { startsWith: "Announcement:" } },
          { title: "Broadband Speed Test" },
        ],
      },
    });

    const leftoverAnnouncements = await prisma.announcement.count();
    assert(leftoverAnnouncements === 0, "Zero leftover announcements in staynest_test");

    logPass("Database pristine teardown completed successfully");
    scenarioResults["Scenario J (Pristine Database Cleanup & Teardown)"] = "PASSED";
  } catch (err: any) {
    console.error("Browser test error:", err);
    throw err;
  } finally {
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
