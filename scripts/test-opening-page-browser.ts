import "./test-preflight.js";
/**
 * StayNest – Premium Animated Opening Page
 * React Bits Pro: Vapor Type + ASCII Stream Integration
 * Playwright Browser E2E Test Suite
 *
 * Scenarios:
 * Scenario A: Unauthenticated Visitor on "/" lands on Opening Page
 * Scenario B: ASCII Stream Canvas & Vignette Layers Mounted
 * Scenario C: Vapor Type Brand & Screen-Reader Accessible Heading
 * Scenario D: Tagline "Smart Living. Simplified." Rendered
 * Scenario E: "Enter StayNest" Button Click Navigates to "/login"
 * Scenario F: Mobile Viewport (375x667) Responsiveness & No Horizontal Overflow
 * Scenario G: Authenticated User Redirect Logic (Owner & Member)
 * Scenario H: Teardown & Clean State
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
import { UserRole } from "@prisma/client";
import { generateToken } from "../src/utils/token.js";
import { env } from "../src/config/env.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

const BROWSER_TEST_PORT = 5139;
const BASE_URL = `http://127.0.0.1:${BROWSER_TEST_PORT}`;

let server: http.Server;
let browser: Browser;
let context: BrowserContext;
let page: Page;

let assertionCount = 0;
function testAssert(condition: any, message: string) {
  assert(condition, message);
  assertionCount++;
  console.log(`    ✓ Assert [${assertionCount}]: ${message}`);
}

async function startTestServer(): Promise<http.Server> {
  const app = express();
  app.set("trust proxy", false);

  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  // Mount backend API routes
  app.use("/api", apiRoutes);

  // Serve compiled production frontend
  const distPath = path.resolve(__dirname, "../frontend/dist");
  app.use(express.static(distPath));

  // SPA fallback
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

async function runOpeningPageBrowserTests() {
  console.log("\n===============================================================================");
  console.log("  StayNest – Premium Animated Opening Page Playwright E2E Suite");
  console.log("  Components: React Bits Pro Vapor Type & ASCII Stream");
  console.log("===============================================================================\n");

  server = await startTestServer();
  console.log(`[Setup] Test server running at ${BASE_URL}`);

  browser = await chromium.launch({
    channel: "msedge",
    headless: true,
  });

  context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  page = await context.newPage();
  page.on("console", (msg) => console.log(`[Browser Console] [${msg.type()}] ${msg.text()}`));
  page.on("pageerror", (err) => console.log(`[Browser PageError]`, err));

  try {
    // ---------------------------------------------------------------------------
    // Scenario A: Unauthenticated Visitor on "/" lands on Opening Page
    // ---------------------------------------------------------------------------
    console.log("\n▶ Scenario A: Unauthenticated Visitor on '/' lands on Opening Page");
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    console.log(`[Navigation] Initial URL: ${page.url()}`);
    const bodyHtml = await page.evaluate(() => document.body.innerHTML);
    console.log(`[Navigation] Body snippet: ${bodyHtml.slice(0, 300)}`);

    const openingContainer = await page.waitForSelector('[data-testid="opening-page"]', { timeout: 8000 });
    testAssert(!!openingContainer, "Opening page main container is mounted on '/'");

    const currentUrl = page.url();
    testAssert(currentUrl.endsWith("/") || currentUrl === `${BASE_URL}/`, "Unauthenticated visitor remains on '/' without redirect to /login");

    // ---------------------------------------------------------------------------
    // Scenario B: ASCII Stream Canvas & Vignette Layers Mounted
    // ---------------------------------------------------------------------------
    console.log("\n▶ Scenario B: ASCII Stream Canvas & Vignette Layers Mounted");
    const canvasCount = await page.locator("canvas").count();
    testAssert(canvasCount >= 1, `At least one WebGL / ASCII Stream canvas rendered on opening page (found ${canvasCount})`);

    const headerBadge = await page.locator("header span").textContent();
    testAssert(headerBadge?.includes("StayNest PG Management"), `Header brand badge displays '${headerBadge}'`);

    // ---------------------------------------------------------------------------
    // Scenario C: Vapor Type Brand & Screen-Reader Accessible Heading
    // ---------------------------------------------------------------------------
    console.log("\n▶ Scenario C: Vapor Type Brand & Screen-Reader Accessible Heading");
    const srHeading = await page.locator("h1.sr-only").textContent();
    testAssert(srHeading?.includes("StayNest"), "Screen-reader accessible h1 heading is present");

    const brandContainer = await page.waitForSelector('[data-testid="brand-vapor-container"]', { timeout: 5000 });
    testAssert(!!brandContainer, "Brand Vapor Type container is mounted");

    const vaporText = await page.locator('[data-testid="brand-vapor-container"]').textContent();
    testAssert(vaporText?.includes("StayNest"), `Vapor Type displays brand text 'StayNest' (content: '${vaporText}')`);
    testAssert(!vaporText?.includes("0:"), `No unwanted '0:' prefix in brand container text (content: '${vaporText}')`);

    const vaporWords = await page.locator('[data-vapor-word]').allTextContents();
    testAssert(vaporWords.length > 0 && vaporWords[0] === "StayNest", `Vapor word span exact text is 'StayNest' without numeric prefix (received: '${vaporWords[0]}')`);
    testAssert(!vaporWords.some((w) => w.startsWith("0:")), `No vapor word starts with '0:' prefix`);

    // ---------------------------------------------------------------------------
    // Scenario D: Tagline "Smart Living. Simplified." Rendered
    // ---------------------------------------------------------------------------
    console.log("\n▶ Scenario D: Tagline 'Smart Living. Simplified.' Rendered");
    const taglineElement = await page.waitForSelector('[data-testid="opening-tagline"]', { timeout: 5000 });
    testAssert(!!taglineElement, "Tagline element is mounted");

    const taglineText = await taglineElement.textContent();
    testAssert(taglineText?.includes("Smart Living") && taglineText?.includes("Simplified"), `Tagline text matches requirement: '${taglineText?.trim()}'`);

    // ---------------------------------------------------------------------------
    // Scenario E: "Enter StayNest" Button Click Navigates to "/login"
    // ---------------------------------------------------------------------------
    console.log("\n▶ Scenario E: 'Enter StayNest' Button Click Navigates to '/login'");
    const enterButton = await page.waitForSelector('[data-testid="enter-staynest-button"]', { timeout: 5000 });
    testAssert(!!enterButton, "'Enter StayNest' button is visible and actionable");

    const buttonText = await enterButton.textContent();
    testAssert(buttonText?.includes("Enter StayNest"), `Button text is '${buttonText?.trim()}'`);

    await Promise.all([
      page.waitForURL("**/login", { timeout: 8000 }),
      enterButton.click(),
    ]);

    testAssert(page.url().includes("/login"), "Clicking 'Enter StayNest' navigated successfully to '/login'");

    const loginTitle = await page.locator("h2").first().textContent();
    testAssert(!!loginTitle, `Login page header rendered: '${loginTitle}'`);

    // ---------------------------------------------------------------------------
    // Scenario F: Mobile Viewport (375x667) Responsiveness & No Horizontal Overflow
    // ---------------------------------------------------------------------------
    console.log("\n▶ Scenario F: Mobile Viewport (375x667) Responsiveness");
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });

    const mobileOpening = await page.waitForSelector('[data-testid="opening-page"]');
    testAssert(!!mobileOpening, "Opening page renders cleanly at 375px mobile viewport");

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    testAssert(scrollWidth <= clientWidth, `No horizontal overflow at 375px viewport (scrollWidth: ${scrollWidth}, clientWidth: ${clientWidth})`);

    const mobileButton = await page.waitForSelector('[data-testid="enter-staynest-button"]');
    const buttonBox = await mobileButton.boundingBox();
    testAssert(!!buttonBox && buttonBox.width > 200 && buttonBox.height >= 44, `Enter StayNest button meets touch target accessibility (w: ${buttonBox?.width}px, h: ${buttonBox?.height}px)`);

    const mobileVaporWords = await page.locator('[data-vapor-word]').allTextContents();
    testAssert(mobileVaporWords.length > 0 && mobileVaporWords[0] === "StayNest", `Mobile viewport Vapor word is exactly 'StayNest' without prefix (received: '${mobileVaporWords[0]}')`);
    testAssert(!mobileVaporWords.some((w) => w.startsWith("0:")), `No '0:' prefix present on mobile viewport`);

    // ---------------------------------------------------------------------------
    // Scenario G: Authenticated User Navigation Logic
    // ---------------------------------------------------------------------------
    console.log("\n▶ Scenario G: Authenticated User Navigation Logic");
    await page.setViewportSize({ width: 1280, height: 800 });
    const owner = await prisma.user.findFirst({ where: { role: UserRole.OWNER } });
    const ownerToken = generateToken({
      userId: owner?.id || 1,
      email: owner?.email || "owner@staynest.local",
      role: UserRole.OWNER,
      tokenVersion: owner?.tokenVersion || 0,
    });

    await context.addCookies([
      {
        name: env.COOKIE_NAME,
        value: ownerToken,
        domain: "127.0.0.1",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);

    // An authenticated owner accessing "/" should see the Dashboard
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    console.log(`[Scenario G] Owner visiting URL: ${page.url()}`);
    const ownerBody = await page.evaluate(() => document.body.innerHTML);
    console.log(`[Scenario G] Owner page body snippet: ${ownerBody.slice(0, 400)}`);
    const ownerDashboardIndicator = await page.locator("text=Owner Portal").or(page.locator("text=Floor & Rooms")).first().isVisible();
    testAssert(ownerDashboardIndicator, "Authenticated owner visiting '/' is rendered inside DashboardLayout");

    // Clean cookies
    await context.clearCookies();

    // ---------------------------------------------------------------------------
    // Scenario H: prefers-reduced-motion Graceful Fallback
    // ---------------------------------------------------------------------------
    console.log("\n▶ Scenario H: prefers-reduced-motion Graceful Fallback");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });

    const reducedBrand = await page.locator('[data-testid="brand-vapor-container"] span').first().textContent();
    testAssert(reducedBrand === "StayNest", `Reduced motion renders static text fallback 'StayNest' (received '${reducedBrand}')`);

    console.log("\n===============================================================================");
    console.log(`  All Opening Page E2E Tests PASSED! Total Assertions: ${assertionCount}`);
    console.log("===============================================================================\n");
  } finally {
    if (page) await page.close();
    if (context) await context.close();
    if (browser) await browser.close();
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }
}

runOpeningPageBrowserTests().catch((err) => {
  console.error("Test failed with error:", err);
  process.exit(1);
});
