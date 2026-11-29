import "./test-preflight.js";
import { execSync } from "child_process";
import path from "path";

interface SuiteResult {
  index: number;
  script: string;
  name: string;
  count: number;
  unit: "assertions" | "scenarios";
  status: "PASS" | "FAIL";
  exitCode: number;
  dbTarget: string;
  rawSummaryLine: string;
}

const suites: Array<{ script: string; name: string }> = [
  { script: "scripts/test-auth.ts", name: "Phase 3.1 Authentication & Security" },
  { script: "scripts/test-phase4.ts", name: "Phase 4 Inventory & Dashboard API" },
  { script: "scripts/test-phase5a.ts", name: "Phase 5A Member Management API" },
  { script: "scripts/test-phase5b.ts", name: "Phase 5B Bed Allocation & Concurrency" },
  { script: "scripts/test-phase6a.ts", name: "Phase 6A Rent Record Management" },
  { script: "scripts/test-phase6b.ts", name: "Phase 6B Payment & Ledger Backend" },
  { script: "scripts/test-phase7a.ts", name: "Phase 7A Auth & Dashboard UI" },
  { script: "scripts/test-phase7b.ts", name: "Phase 7B Bed Allocation UI" },
  { script: "scripts/test-phase7c.ts", name: "Phase 7C Member Management UI" },
  { script: "scripts/test-phase7d.ts", name: "Phase 7D Rent Management UI" },
  { script: "scripts/test-phase7d-browser.ts", name: "Phase 7D Playwright Browser Suite" },
  { script: "scripts/test-phase7e.ts", name: "Phase 7E Payment Collection UI" },
  { script: "scripts/test-phase7e-browser.ts", name: "Phase 7E Playwright Browser Suite" },
  { script: "scripts/test-phase7f.ts", name: "Phase 7F Complaints & Maintenance UI" },
  { script: "scripts/test-phase7f-browser.ts", name: "Phase 7F Playwright Browser Suite" },
  { script: "scripts/test-phase7g.ts", name: "Phase 7G Announcements & Notifications" },
  { script: "scripts/test-phase7g-browser.ts", name: "Phase 7G Playwright Browser Suite" },
  { script: "scripts/test-phase7g1.ts", name: "Phase 7G.1 Announcement Integrity & Remediation" },
  { script: "scripts/test-phase7h.ts", name: "Phase 7H Member Portal Integration" },
  { script: "scripts/test-phase7h-browser.ts", name: "Phase 7H Playwright Browser Suite" },
  { script: "scripts/test-phase7c-kyc.ts", name: "Phase 7C.1 KYC Security Audit" },
  { script: "scripts/test-phase7c-financial.ts", name: "Phase 7C.1 Financial Verification" },
  { script: "scripts/test-partially-paid-overdue.ts", name: "Phase 7C.1 Overdue Rent Lifecycle" },
  { script: "scripts/test-phase7c-browser.ts", name: "Phase 7C.1 Playwright Browser Suite" },
  { script: "scripts/test-member-onboarding.ts", name: "Member Onboarding & Password Recovery" },
];

function extractCountFromOutput(output: string, scriptPath: string): { count: number; unit: "assertions" | "scenarios"; rawSummaryLine: string } {
  // If this is a browser test script, count the scenarios (A through J/H/I)
  if (scriptPath.includes("browser")) {
    const scenarioMatches = output.match(/Scenario [A-J].*?:\s*PASSED/gi);
    if (scenarioMatches && scenarioMatches.length > 0) {
      return {
        count: scenarioMatches.length,
        unit: "scenarios",
        rawSummaryLine: `${scenarioMatches.length} scenarios passed`,
      };
    }
  }

  // Check for test summary patterns e.g. "Test Summary: X/X Assertions Passed" or "ALL X/X ASSERTIONS PASSED"
  const summaryMatch = output.match(/Test Summary:\s*(\d+)\/(\d+)\s*(?:Security\s*)?Assertions\s*Passed/i) ||
    output.match(/Summary:\s*(\d+)\/(\d+)\s*Assertions\s*Passed/i) ||
    output.match(/ALL\s*(\d+)\/(\d+)\s*ASSERTIONS\s*PASSED/i) ||
    output.match(/SUMMARY:\s*(\d+)\/(\d+)\s*PASSED/i) ||
    output.match(/(\d+)\/(\d+)\s*ASSERTIONS\s*PASSED/i);

  if (summaryMatch) {
    return {
      count: parseInt(summaryMatch[1], 10),
      unit: "assertions",
      rawSummaryLine: summaryMatch[0],
    };
  }

  // Fallback: search for passed assertion lines
  const passLines = output.split("\n").filter((l) => l.includes("✓") || l.includes("✅"));
  return {
    count: passLines.length,
    unit: "assertions",
    rawSummaryLine: `Counted ${passLines.length} pass markers`,
  };
}

async function runReconciliation() {
  console.log("==================================================================");
  console.log(`  STAYNEST: PROGRAMMATIC ${suites.length}-SUITE TEST RECONCILIATION RUNNER`);
  console.log("==================================================================\n");

  const results: SuiteResult[] = [];

  for (let i = 0; i < suites.length; i++) {
    const s = suites[i];
    process.stdout.write(`[${i + 1}/${suites.length}] Executing ${s.script}... `);
    const start = Date.now();

    try {
      const output = execSync(`npx tsx "${s.script}"`, {
        encoding: "utf8",
        env: {
          ...process.env,
          NODE_ENV: "test",
          DISABLE_RATE_LIMIT: "true",
        },
      });

      const extracted = extractCountFromOutput(output, s.script);
      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      console.log(`PASS (${extracted.count} ${extracted.unit}, ${elapsed}s)`);

      results.push({
        index: i + 1,
        script: s.script,
        name: s.name,
        count: extracted.count,
        unit: extracted.unit,
        status: "PASS",
        exitCode: 0,
        dbTarget: "staynest_test",
        rawSummaryLine: extracted.rawSummaryLine,
      });
    } catch (err: any) {
      const output = err.stdout?.toString() || err.stderr?.toString() || err.message;
      const extracted = extractCountFromOutput(output, s.script);
      console.log(`FAIL (Exit ${err.status || 1})`);
      results.push({
        index: i + 1,
        script: s.script,
        name: s.name,
        count: extracted.count,
        unit: extracted.unit,
        status: "FAIL",
        exitCode: err.status || 1,
        dbTarget: "staynest_test",
        rawSummaryLine: extracted.rawSummaryLine,
      });
    }
  }

  console.log("\n==================================================================");
  console.log("  ACTUAL EMITTED REGRESSION TEST RESULTS (PROGRAMMATIC TABULATION)");
  console.log("==================================================================");
  console.log(
    "| # | Test Suite | Script Path | Emitted Count | Unit | Exit Code | DB Target | Status |"
  );
  console.log(
    "|---|---|---|---|---|---|---|---|"
  );

  let grandTotal = 0;
  let totalAssertions = 0;
  let totalScenarios = 0;

  for (const r of results) {
    grandTotal += r.count;
    if (r.unit === "assertions") totalAssertions += r.count;
    if (r.unit === "scenarios") totalScenarios += r.count;

    console.log(
      `| ${r.index} | ${r.name} | \`${r.script}\` | **${r.count}** | ${r.unit} | ${r.exitCode} | \`${r.dbTarget}\` | ${r.status === "PASS" ? "✅ PASS" : "❌ FAIL"} |`
    );
  }

  console.log("==================================================================");
  console.log(`GRAND TOTAL: ${grandTotal} (${totalAssertions} assertions across ${results.filter((r) => r.unit === "assertions").length} suites + ${totalScenarios} scenarios across ${results.filter((r) => r.unit === "scenarios").length} browser suites)`);
  console.log(`ALL ${suites.length} SUITES EXITED 0: ${results.every((r) => r.exitCode === 0)}`);
  console.log("==================================================================\n");
}

runReconciliation().catch((err) => {
  console.error("Reconciliation runner failed:", err);
  process.exit(1);
});
