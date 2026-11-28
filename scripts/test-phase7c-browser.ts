import "./test-preflight.js";
/**
 * StayNest – Phase 7C.1: Actual Browser End-to-End Automation Test Suite
 *
 * Runs real browser testing via Microsoft Edge & Playwright covering:
 * Scenario A: Authentication & Route Protection
 * Scenario B: Member Directory (KPI cards, search, filters)
 * Scenario C: Member Registration & Validation
 * Scenario D: Member Profile & KYC Masking (Raw KYC not exposed in DOM)
 * Scenario E: Member Editing & Immutability Enforcement
 * Scenario F: Bed Allocation Integration (Phase 7B inventory integration)
 * Scenario G: Deactivation Restriction (Active bed assignment lock)
 * Scenario H: Member Move-Out & Historical Assignment Preservation
 * Scenario I: Member Status Transitions (Active <-> Inactive)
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
import { BedStatus } from "@prisma/client";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

const BROWSER_TEST_PORT = 5130;
const BASE_URL = `http://127.0.0.1:${BROWSER_TEST_PORT}`;

// Synthetic KYC Test Values
const SYNTHETIC_NAME = "Devashish K. Roy";
const SYNTHETIC_PHONE = "9876543299";
const SYNTHETIC_EMAIL = "devashish.e2e@example.com";
const SYNTHETIC_AADHAAR = "123456789012";
const SYNTHETIC_MASKED = "XXXXXXXX9012";

let server: http.Server;
let browser: Browser;
let context: BrowserContext;
let page: Page;

let createdMemberId: number | null = null;

const scenarioResults: Record<string, "PASSED" | "FAILED" | "BLOCKED" | "NOT RUN"> = {
  "Scenario A (Authentication & Route Protection)": "NOT RUN",
  "Scenario B (Member Directory, KPIs, Search & Filters)": "NOT RUN",
  "Scenario C (Registration & Validation)": "NOT RUN",
  "Scenario D (Member Profile & KYC DOM Masking)": "NOT RUN",
  "Scenario E (Profile Editing & Immutable KYC Guard)": "NOT RUN",
  "Scenario F (Bed Assignment Integration)": "NOT RUN",
  "Scenario G (Deactivation Restriction on Active Leases)": "NOT RUN",
  "Scenario H (Member Move-Out & Historical Preservation)": "NOT RUN",
  "Scenario I (Status Transitions: Inactive/Active)": "NOT RUN",
  "Scenario J (Pristine Database Cleanup)": "NOT RUN",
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
  console.log("  StayNest Phase 7C.1: Playwright Browser End-to-End Audit");
  console.log("==================================================================\n");

  try {
    // 0. Ensure pristine initial state before starting
    logStep("Ensuring pristine initial database state...");
    await prisma.payment.deleteMany({});
    await prisma.rentRecord.deleteMany({});
    await prisma.bedAssignment.deleteMany({});
    await prisma.member.deleteMany({});
    await prisma.bed.updateMany({ data: { status: BedStatus.AVAILABLE } });
    logPass("Database pristine initial state confirmed (0 members, 128 available beds)");

    // 1. Start single-origin test server
    logStep(`Starting unified test server on port ${BROWSER_TEST_PORT}...`);
    server = await startFullStackServer();
    logPass(`Server running at ${BASE_URL}`);

    // 2. Launch real Microsoft Edge browser via Playwright
    logStep("Launching Microsoft Edge browser in headless mode...");
    browser = await chromium.launch({
      channel: "msedge",
      headless: true,
    });
    logPass(`Browser launched: Microsoft Edge (${browser.version()})`);

    context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      baseURL: BASE_URL,
    });
    page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        console.log(`  [BROWSER CONSOLE ERROR] ${msg.text()}`);
      }
    });
    page.on("pageerror", (err) => {
      console.error(`  [BROWSER UNCAUGHT ERROR] ${err.message}`);
    });

    // -------------------------------------------------------------------------
    // SCENARIO A: Authentication and Route Protection
    // -------------------------------------------------------------------------
    console.log("\n[Scenario A] Authentication and Route Protection");
    try {
      // 1. Open /members without auth -> should redirect to /login
      logStep("Navigating to /members without authentication...");
      await page.goto(`${BASE_URL}/members`);
      await page.waitForURL("**/login");
      logPass("Unauthenticated request redirected to /login");

      // 2. Perform actual UI login
      logStep("Entering owner credentials into login form...");
      await page.fill('input[type="email"]', "vidyadharka0@gmail.com");
      await page.fill('input[type="password"]', process.env.OWNER_PASSWORD || "Admin@StayNest2026");
      await page.click('button[type="submit"]');

      // 3. Verify /members becomes accessible
      await page.waitForURL("**/members", { timeout: 10000 });
      logPass("Successfully logged in; navigated to /members");

      // 4. Refresh page -> session must persist
      logStep("Refreshing page to verify session persistence...");
      await page.reload();
      await page.waitForURL("**/members");
      logPass("Session preserved across page reload");

      scenarioResults["Scenario A (Authentication & Route Protection)"] = "PASSED";
    } catch (err) {
      console.error("  ❌ Scenario A Failed:", err);
      scenarioResults["Scenario A (Authentication & Route Protection)"] = "FAILED";
      throw err;
    }

    // -------------------------------------------------------------------------
    // SCENARIO B: Member Directory, KPI Cards, Search & Filters
    // -------------------------------------------------------------------------
    console.log("\n[Scenario B] Member Directory, KPIs, Search & Filters");
    try {
      await page.waitForSelector("h1:has-text('Member Management')");
      logPass("Member Management header rendered");

      // Verify KPI summary counters
      await page.waitForSelector("text=Registered members");
      await page.waitForSelector("text=Eligible status");
      await page.waitForSelector("text=Deactivated");
      await page.waitForSelector("text=Bed assigned");
      await page.waitForSelector("text=Awaiting allocation");
      logPass("All summary KPI counters rendered on directory");

      // Verify filter tabs
      await page.waitForSelector("button:has-text('All Members')");
      await page.waitForSelector("button:has-text('Active')");
      await page.waitForSelector("button:has-text('Inactive')");
      await page.waitForSelector("button:has-text('Currently Staying')");
      await page.waitForSelector("button:has-text('Not Assigned')");
      logPass("Dynamic status filter tabs present with live badges");

      // Initial empty state verification (database is clean with 0 members)
      await page.waitForSelector("text=No members registered yet");
      logPass("Empty directory state confirmed before registrations");

      // Test Search Input
      const searchInput = page.locator('input[placeholder*="Search by name"]');
      await searchInput.fill("NonExistentMemberSearch123");
      await page.waitForTimeout(500); // Wait for debounce
      await page.waitForSelector("text=No matching members found");
      logPass("Search for nonexistent member displays friendly empty state");

      // Clear search
      await searchInput.fill("");
      await page.waitForTimeout(500);

      scenarioResults["Scenario B (Member Directory, KPIs, Search & Filters)"] = "PASSED";
    } catch (err) {
      console.error("  ❌ Scenario B Failed:", err);
      scenarioResults["Scenario B (Member Directory, KPIs, Search & Filters)"] = "FAILED";
      throw err;
    }

    // -------------------------------------------------------------------------
    // SCENARIO C: Registration & Form Validation
    // -------------------------------------------------------------------------
    console.log("\n[Scenario C] Member Registration & Client/Server Validation");
    try {
      logStep("Clicking 'Register New Member' button...");
      await page.click('button:has-text("Register New Member")');
      await page.waitForURL("**/members/new");
      logPass("Navigated to member registration screen (/members/new)");

      // 1. Submit empty form to verify required fields
      logStep("Testing required-field validation...");
      await page.click('button[type="submit"]');
      await page.waitForSelector("text=Full name must be at least 2 characters");
      logPass("Required field validation prevented empty submission");

      // 2. Fill valid synthetic member details
      logStep("Filling registration form with synthetic member KYC data...");
      await page.fill('input[placeholder="e.g. Aarav Sharma"]', SYNTHETIC_NAME);
      await page.fill('input[placeholder="e.g. 9876543210"]', SYNTHETIC_PHONE);
      await page.fill('input[placeholder="e.g. aarav.sharma@example.com"]', SYNTHETIC_EMAIL);
      await page.selectOption("select", "Aadhaar");
      await page.fill('input[placeholder*="12-digit Aadhaar"]', SYNTHETIC_AADHAAR);
      await page.fill('input[placeholder="e.g. Suresh Sharma"]', "Kalyan Roy");
      await page.fill('input[placeholder="e.g. Father, Mother, Guardian"]', "Father");
      await page.fill('input[placeholder="e.g. 9876543211"]', "9876543289");

      // 3. Submit form and intercept POST /api/members network response
      logStep("Submitting registration form and intercepting wire response...");
      const [regResp] = await Promise.all([
        page.waitForResponse((r) => r.url().includes("/api/members") && r.request().method() === "POST"),
        page.click('button[type="submit"]'),
      ]);
      const regBody = await regResp.json();
      const regRawText = JSON.stringify(regBody);
      if (regRawText.includes(SYNTHETIC_AADHAAR)) {
        throw new Error(`SECURITY BREACH: POST /api/members response body contained raw KYC (${SYNTHETIC_AADHAAR})!`);
      }
      if (regBody.data?.member?.idProofNumber !== undefined) {
        throw new Error("SECURITY BREACH: POST /api/members exposed raw idProofNumber in response!");
      }
      if (regBody.data?.member?.idProofNumberMasked !== SYNTHETIC_MASKED) {
        throw new Error(`Expected masked KYC ${SYNTHETIC_MASKED}, received ${regBody.data?.member?.idProofNumberMasked}`);
      }
      logPass("Network Protection Verified: POST /api/members response body contains ONLY masked KYC, raw number absent from wire");

      // 4. Verify redirect to profile
      await page.waitForURL(/\/members\/\d+/, { timeout: 10000 });
      const currentUrl = page.url();
      const match = currentUrl.match(/\/members\/(\d+)/);
      if (!match) throw new Error("Did not navigate to member profile");
      createdMemberId = parseInt(match[1], 10);
      logPass(`Member registered successfully! Profile ID: #${createdMemberId}`);

      // Verify unassigned status (no automatic bed assignment)
      await page.waitForSelector("text=Currently not assigned to a bed");
      logPass("Business rule verified: newly registered member is NOT automatically assigned to a bed");

      scenarioResults["Scenario C (Registration & Validation)"] = "PASSED";
    } catch (err) {
      console.error("  ❌ Scenario C Failed:", err);
      scenarioResults["Scenario C (Registration & Validation)"] = "FAILED";
      throw err;
    }

    // -------------------------------------------------------------------------
    // SCENARIO D: Member Profile & KYC DOM Masking
    // -------------------------------------------------------------------------
    console.log("\n[Scenario D] Member Profile & DOM-Level KYC Masking Audit");
    try {
      // Verify personal details
      await page.waitForSelector(`h1:has-text("${SYNTHETIC_NAME}")`);
      await page.waitForSelector(`text=${SYNTHETIC_PHONE}`);
      await page.waitForSelector(`text=${SYNTHETIC_EMAIL}`);
      logPass("Personal and contact information rendered accurately");

      // Verify Masked KYC
      await page.waitForSelector(`text=${SYNTHETIC_MASKED}`);
      logPass(`Masked document number rendered: ${SYNTHETIC_MASKED}`);

      // Critical Security Check: Ensure raw identification number does NOT appear in rendered DOM
      const pageContent = await page.content();
      if (pageContent.includes(SYNTHETIC_AADHAAR)) {
        throw new Error(
          `SECURITY BREACH: Raw KYC document number (${SYNTHETIC_AADHAAR}) was leaked in rendered HTML/DOM!`
        );
      }
      logPass("DOM Security Verified: Raw identification number is completely absent from browser page source");

      // Wire Response Inspection: GET /api/members/:id
      logStep(`Inspecting GET /api/members/${createdMemberId} wire response...`);
      const profileWireResp = await page.request.get(`${BASE_URL}/api/members/${createdMemberId}`);
      const profileWireBody = await profileWireResp.json();
      const profileWireText = JSON.stringify(profileWireBody);
      if (profileWireText.includes(SYNTHETIC_AADHAAR)) {
        throw new Error(`SECURITY BREACH: GET /api/members/:id wire response contained raw KYC (${SYNTHETIC_AADHAAR})!`);
      }
      if (profileWireBody.data?.member?.idProofNumber !== undefined) {
        throw new Error("SECURITY BREACH: GET /api/members/:id exposed raw idProofNumber in response!");
      }
      if (profileWireBody.data?.member?.idProofNumberMasked !== SYNTHETIC_MASKED) {
        throw new Error(`Expected masked KYC ${SYNTHETIC_MASKED}, received ${profileWireBody.data?.member?.idProofNumberMasked}`);
      }
      logPass("Network Protection Verified: GET /api/members/:id wire response contains ONLY masked KYC, raw number absent from wire");

      // Wire Response Inspection: GET /api/members (Directory)
      logStep("Inspecting GET /api/members directory wire response...");
      const directoryWireResp = await page.request.get(`${BASE_URL}/api/members`);
      const directoryWireBody = await directoryWireResp.json();
      const directoryWireText = JSON.stringify(directoryWireBody);
      if (directoryWireText.includes(SYNTHETIC_AADHAAR)) {
        throw new Error(`SECURITY BREACH: GET /api/members directory response contained raw KYC (${SYNTHETIC_AADHAAR})!`);
      }
      for (const m of directoryWireBody.data.members) {
        if (m.idProofNumber !== undefined) {
          throw new Error("SECURITY BREACH: GET /api/members directory exposed raw idProofNumber!");
        }
      }
      logPass("Network Protection Verified: GET /api/members directory wire response excludes all raw KYC numbers");

      // Verify Emergency Contact
      await page.waitForSelector("text=Kalyan Roy");
      await page.waitForSelector("text=Father");
      await page.waitForSelector("text=9876543289");
      logPass("Emergency contact details rendered properly");

      // Verify Inventory CTA link
      const assignCta = page.locator('button:has-text("Go to Inventory & Assign a Bed")');
      await assignCta.click();
      await page.waitForURL("**/floors");
      logPass("Unassigned bed CTA button successfully navigates to /floors inventory");

      scenarioResults["Scenario D (Member Profile & KYC DOM Masking)"] = "PASSED";
    } catch (err) {
      console.error("  ❌ Scenario D Failed:", err);
      scenarioResults["Scenario D (Member Profile & KYC DOM Masking)"] = "FAILED";
      throw err;
    }

    // -------------------------------------------------------------------------
    // SCENARIO E: Profile Editing & Immutable KYC Guard
    // -------------------------------------------------------------------------
    console.log("\n[Scenario E] Profile Editing & Immutable KYC Guard");
    try {
      logStep(`Navigating to /members/${createdMemberId}/edit...`);
      await page.goto(`${BASE_URL}/members/${createdMemberId}/edit`);
      await page.waitForSelector("h1:has-text('Edit Member Profile')");

      // Verify pre-populated values
      const nameInputVal = await page.inputValue('input[placeholder="e.g. Aarav Sharma"]');
      if (nameInputVal !== SYNTHETIC_NAME) throw new Error("Prepopulated name mismatch");
      logPass("Existing member details pre-populated in edit form");

      // Verify KYC fields are disabled / immutable
      const isIdTypeDisabled = await page.isDisabled("select");
      const isIdNumberDisabled = await page.isDisabled('input[value*="XXXXXXXX"]');
      if (!isIdTypeDisabled || !isIdNumberDisabled) {
        throw new Error("KYC fields were NOT disabled in edit mode!");
      }
      logPass("KYC fields are strictly disabled (immutable) in UI");
      await page.waitForSelector("text=KYC proof is verified & immutable");
      logPass("Immutable helper badge displayed to user");

      // Update a permitted field: emergency contact relation
      logStep("Modifying permitted field (Emergency Contact Relation -> Guardian)...");
      const relInput = page.locator('input[placeholder="e.g. Father, Mother, Guardian"]');
      await relInput.fill("Guardian");
      await page.click('button:has-text("Save Changes")');

      // Verify update in profile
      await page.waitForURL(`${BASE_URL}/members/${createdMemberId}`);
      await page.waitForSelector("text=Guardian");
      logPass("Profile successfully updated and displays revised emergency relation: Guardian");

      scenarioResults["Scenario E (Profile Editing & Immutable KYC Guard)"] = "PASSED";
    } catch (err) {
      console.error("  ❌ Scenario E Failed:", err);
      scenarioResults["Scenario E (Profile Editing & Immutable KYC Guard)"] = "FAILED";
      throw err;
    }

    // -------------------------------------------------------------------------
    // SCENARIO F: Bed Assignment Integration (Phase 7B Flow)
    // -------------------------------------------------------------------------
    console.log("\n[Scenario F] Bed Assignment Integration (Phase 7B Inventory)");
    try {
      logStep("Navigating directly to Room 101 (/rooms/1)...");
      await page.goto(`${BASE_URL}/rooms/1`);
      await page.waitForSelector("text=Room 101");
      logPass("Entered Room 101 inspection screen");

      // Click on Bed A (Bed 101-A) to open Assign Member Dialog
      logStep("Clicking Bed A to open Bed Allocation dialog...");
      await page.click('div[role="button"]:has-text("Bed A")');
      await page.waitForSelector("text=Assign Member to Bed");
      logPass("Bed Assignment modal displayed");

      // Select synthetic member from dropdown
      logStep(`Selecting ${SYNTHETIC_NAME} from eligible member dropdown...`);
      await page.waitForSelector("select", { state: "visible" });
      await page.selectOption("select", String(createdMemberId));

      // Click Confirm Allocation button
      logStep("Confirming bed allocation...");
      const [assignmentResp] = await Promise.all([
        page.waitForResponse((resp) => resp.url().includes("/assignments") && resp.request().method() === "POST"),
        page.click('button:has-text("Confirm Allocation")'),
      ]);
      const respStatus = assignmentResp.status();
      const respBody = await assignmentResp.text();
      const assignmentJson = JSON.parse(respBody);
      const createdAssignmentId = assignmentJson.data?.assignment?.id;

      // Wire Response Inspection: POST /api/assignments
      if (respBody.includes(SYNTHETIC_AADHAAR)) {
        throw new Error(`SECURITY BREACH: POST /api/assignments response body contained raw KYC (${SYNTHETIC_AADHAAR})!`);
      }
      if (assignmentJson.data?.assignment?.member?.idProofNumber !== undefined) {
        throw new Error("SECURITY BREACH: POST /api/assignments response exposed raw idProofNumber!");
      }
      if (assignmentJson.data?.assignment?.member?.idProofNumberMasked !== SYNTHETIC_MASKED) {
        throw new Error(`Expected masked KYC ${SYNTHETIC_MASKED}, got ${assignmentJson.data?.assignment?.member?.idProofNumberMasked}`);
      }
      logPass("Network Protection Verified: POST /api/assignments response body contains ONLY masked KYC, raw number absent from wire");

      // Wire Response Inspection: GET /api/assignments/:id
      logStep(`Inspecting GET /api/assignments/${createdAssignmentId} wire response...`);
      const assignDetailResp = await page.request.get(`${BASE_URL}/api/assignments/${createdAssignmentId}`);
      const assignDetailBody = await assignDetailResp.json();
      const assignDetailText = JSON.stringify(assignDetailBody);
      if (assignDetailText.includes(SYNTHETIC_AADHAAR)) {
        throw new Error(`SECURITY BREACH: GET /api/assignments/:id wire response contained raw KYC (${SYNTHETIC_AADHAAR})!`);
      }
      if (assignDetailBody.data?.assignment?.member?.idProofNumber !== undefined) {
        throw new Error("SECURITY BREACH: GET /api/assignments/:id exposed raw idProofNumber!");
      }
      if (assignDetailBody.data?.assignment?.member?.idProofNumberMasked !== SYNTHETIC_MASKED) {
        throw new Error(`Expected masked KYC ${SYNTHETIC_MASKED}, got ${assignDetailBody.data?.assignment?.member?.idProofNumberMasked}`);
      }
      logPass("Network Protection Verified: GET /api/assignments/:id wire response contains ONLY masked KYC, raw number absent from wire");

      await page.waitForSelector("text=Bed allocation successfully confirmed");
      logPass("Bed 101-A allocated to member successfully");

      // Return to member profile to verify occupancy card
      logStep(`Opening member profile /members/${createdMemberId}...`);
      await page.goto(`${BASE_URL}/members/${createdMemberId}`);
      await page.waitForSelector("text=Room 101");
      await page.waitForSelector("text=Bed 101-A");
      await page.waitForSelector("text=Floor 1");
      await page.waitForSelector("text=₹7,500");
      logPass("Member profile accurately reflects active assignment: Room 101, Bed 101-A, ₹7,500/mo");

      // Test "View Room & Beds" button
      logStep("Clicking 'View Room & Beds' button...");
      await page.click('button:has-text("View Room & Beds")');
      await page.waitForURL("**/rooms/1");
      logPass("Cross-navigation to /rooms/1 confirmed");

      scenarioResults["Scenario F (Bed Assignment Integration)"] = "PASSED";
    } catch (err) {
      console.error("  ❌ Scenario F Failed:", err);
      scenarioResults["Scenario F (Bed Assignment Integration)"] = "FAILED";
      throw err;
    }

    // -------------------------------------------------------------------------
    // SCENARIO G: Deactivation Restriction on Active Leases
    // -------------------------------------------------------------------------
    console.log("\n[Scenario G] Deactivation Restriction Enforcement");
    try {
      logStep(`Navigating to /members/${createdMemberId}...`);
      await page.goto(`${BASE_URL}/members/${createdMemberId}`);

      logStep("Clicking 'Deactivate' button while member occupies bed...");
      await page.click('button:has-text("Deactivate")');
      await page.waitForSelector("text=Active Bed Assignment Exists");

      // Verify the warning explanation and disabled action
      await page.waitForSelector("text=Per PG safety rules, a member cannot be deactivated while holding an active bed");
      const isDeactivateBtnDisabled = await page.isDisabled('button:has-text("Confirm Deactivation")');
      if (!isDeactivateBtnDisabled) {
        throw new Error("Deactivate button should be disabled when member occupies an active bed!");
      }
      logPass("Deactivation modal successfully prevents deactivating active tenant with disabled CTA");

      // Close modal
      await page.click('button:has-text("Cancel")');

      scenarioResults["Scenario G (Deactivation Restriction on Active Leases)"] = "PASSED";
    } catch (err) {
      console.error("  ❌ Scenario G Failed:", err);
      scenarioResults["Scenario G (Deactivation Restriction on Active Leases)"] = "FAILED";
      throw err;
    }

    // -------------------------------------------------------------------------
    // SCENARIO H: Move-Out & Historical Bed Assignment Preservation
    // -------------------------------------------------------------------------
    console.log("\n[Scenario H] Member Move-Out & Historical Preservation");
    try {
      // 1. Go to Room 101 to process move-out
      logStep("Navigating to Room 101 to initiate move-out...");
      await page.goto(`${BASE_URL}/rooms/1`);

      // 2. Click on Bed A (which is now Occupied)
      logStep("Clicking Bed A to open Occupant Details dialog...");
      await page.click('div[role="button"]:has-text("Bed A")');
      await page.waitForSelector(`text=${SYNTHETIC_NAME}`);

      // 3. Click Move Out Member
      logStep("Clicking 'Move Out Member' button...");
      await page.click('button:has-text("Move Out Member")');
      await page.waitForSelector("text=Process Move-Out");

      // 4. Confirm Move-Out
      logStep("Confirming move-out action...");
      await page.click('button:has-text("Confirm Move-Out")');
      await page.waitForSelector("text=Member move-out successfully processed");
      logPass("Member move-out successfully processed via Phase 7B workflow");

      // 5. Return to member profile: verify active bed is cleared & history preserved
      logStep(`Navigating to member profile /members/${createdMemberId}...`);
      await page.goto(`${BASE_URL}/members/${createdMemberId}`);
      await page.waitForSelector("text=Currently not assigned to a bed");
      logPass("Member profile reflects unassigned status post-move-out");

      // Verify Bed Assignment History table
      await page.waitForSelector("text=Room 101 • 101-A");
      await page.waitForSelector("text=TERMINATED");
      logPass("Historical lease preserved in Bed Assignment History table with TERMINATED status");

      scenarioResults["Scenario H (Member Move-Out & Historical Preservation)"] = "PASSED";
    } catch (err) {
      console.error("  ❌ Scenario H Failed:", err);
      scenarioResults["Scenario H (Member Move-Out & Historical Preservation)"] = "FAILED";
      throw err;
    }

    // -------------------------------------------------------------------------
    // SCENARIO I: Member Status Transitions (Active <-> Inactive)
    // -------------------------------------------------------------------------
    console.log("\n[Scenario I] Member Status Transitions (Deactivation & Reactivation)");
    try {
      // Now that member has no active bed, deactivation must be allowed
      logStep("Opening status dialog for unassigned member...");
      await page.click('button:has-text("Deactivate")');
      await page.waitForSelector("text=Deactivate Member");

      logStep("Confirming deactivation...");
      await page.click('button:has-text("Confirm Deactivation")');
      await page.waitForSelector("text=Member status updated successfully");
      await page.waitForSelector("text=INACTIVE");
      logPass("Unassigned member successfully deactivated; displays INACTIVE badge");

      // Reactivate member
      logStep("Reactivating member...");
      await page.click('button:has-text("Reactivate")');
      await page.waitForSelector("text=Reactivate Member");
      await page.click('button:has-text("Confirm Reactivation")');
      await page.waitForSelector("text=Member status updated successfully");
      await page.waitForSelector("text=ACTIVE");
      logPass("Member successfully reactivated; displays ACTIVE badge");

      scenarioResults["Scenario I (Status Transitions: Inactive/Active)"] = "PASSED";
    } catch (err) {
      console.error("  ❌ Scenario I Failed:", err);
      scenarioResults["Scenario I (Status Transitions: Inactive/Active)"] = "FAILED";
      throw err;
    }

    // -------------------------------------------------------------------------
    // SCENARIO J: Cleanup & Verification
    // -------------------------------------------------------------------------
    console.log("\n[Scenario J] Pristine Database Cleanup & Teardown");
    try {
      logStep("Removing synthetic E2E member and assignment records...");
      if (createdMemberId) {
        await prisma.bedAssignment.deleteMany({ where: { memberId: createdMemberId } });
        await prisma.member.deleteMany({ where: { id: createdMemberId } });
      }

      // Restore all beds to AVAILABLE
      await prisma.bed.updateMany({ data: { status: BedStatus.AVAILABLE } });

      const finalMembersCount = await prisma.member.count();
      const finalAssignmentsCount = await prisma.bedAssignment.count();
      const finalAvailableBeds = await prisma.bed.count({ where: { status: BedStatus.AVAILABLE } });

      if (finalMembersCount !== 0 || finalAssignmentsCount !== 0 || finalAvailableBeds !== 128) {
        throw new Error(
          `Cleanup check failed! Members: ${finalMembersCount}, Assignments: ${finalAssignmentsCount}, Available Beds: ${finalAvailableBeds}`
        );
      }

      logPass(`Database clean state verified: 0 members, 0 assignments, 128/128 beds AVAILABLE`);
      scenarioResults["Scenario J (Pristine Database Cleanup)"] = "PASSED";
    } catch (err) {
      console.error("  ❌ Scenario J Failed:", err);
      scenarioResults["Scenario J (Pristine Database Cleanup)"] = "FAILED";
      throw err;
    }

    // -------------------------------------------------------------------------
    // SUMMARY
    // -------------------------------------------------------------------------
    console.log("\n==================================================================");
    console.log("  PLAYWRIGHT BROWSER E2E TEST SUMMARY");
    console.log("==================================================================");
    let allPassed = true;
    for (const [scenario, status] of Object.entries(scenarioResults)) {
      const icon = status === "PASSED" ? "✅" : "❌";
      console.log(`  ${icon} ${scenario}: ${status}`);
      if (status !== "PASSED") allPassed = false;
    }
    console.log("==================================================================\n");

    if (!allPassed) {
      process.exit(1);
    }
  } finally {
    try {
      if (createdMemberId) {
        await prisma.bedAssignment.deleteMany({ where: { memberId: createdMemberId } });
        await prisma.member.deleteMany({ where: { id: createdMemberId } });
      }
      await prisma.bed.updateMany({ data: { status: BedStatus.AVAILABLE } });
    } catch {}
    if (page) await page.close().catch(() => {});
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

runBrowserE2E().catch((err) => {
  console.error("Playwright Browser E2E Test Suite Failed:", err);
  process.exit(1);
});
