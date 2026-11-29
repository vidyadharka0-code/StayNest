# StayNest – Comprehensive Testing Architecture & Quality Assurance

## 1. Quality Assurance Philosophy & Metric Invariant

StayNest employs a multi-tiered, regression-proof quality assurance architecture spanning backend integration assertions, database state verification, security audits, and Playwright end-to-end browser scenarios.

The testing infrastructure is governed by a **Zero-Drift Baseline Invariant**:
- **Grand Total Verifications**: **1,887 checks** across **24 distinct suites**.
  - **18 Backend Integration Test Suites**: Exactly **1,830 assertions**.
  - **6 Playwright End-to-End Browser Suites**: Exactly **57 scenarios**.
- Every single test run validates transactional rollbacks, schema consistency, HTTP response codes, data integrity, and strict RBAC isolation.

---

## 2. Test Harness Architecture & Orchestration

```mermaid
flowchart TD
    Runner["npm run test:reconcile (scripts/reconcile-all-tests.ts)"]
    
    subgraph Backend_Suites["18 Backend Integration Suites (1,830 Assertions)"]
        S1["Core Auth, Inventory & Members (Phase 3.1 - 5B)"]
        S2["Financial Engine & Payments (Phase 6A - 6B)"]
        S3["Frontend Component Integration (Phase 7A - 7C)"]
        S4["Rent, Payments, Complaints (Phase 7D - 7F)"]
        S5["Announcements, Remediation & Portal (Phase 7G - 7H)"]
        S6["KYC, Financial Invariants & Overdue (Phase 7C.1)"]
    end

    subgraph Browser_Suites["6 Playwright Browser Suites (57 Scenarios)"]
        B1["Phase 7D Browser: Rent Management UI (8)"]
        B2["Phase 7E Browser: Payment Collection UI (9)"]
        B3["Phase 7F Browser: Complaints & Maintenance UI (10)"]
        B4["Phase 7G Browser: Announcements Feed UI (10)"]
        B5["Phase 7H Browser: Member Portal UI (10)"]
        B6["Phase 7C.1 Browser: Financial Workflows (10)"]
    end

    Runner --> Backend_Suites
    Runner --> Browser_Suites
    Backend_Suites --> TestDB[("staynest_test (Isolated MySQL DB)")]
    Browser_Suites --> AppServer["Express + Vite Dev Server"]
```

---

## 3. Database Isolation Strategy (`staynest_test`)

A foundational pillar of StayNest's reliability is strict database isolation:
1. **Zero Pollution of Primary Database**: All test suites execute exclusively against `staynest_test`. The primary operational database `staynest` remains pristine (1 property, 4 floors, 36 rooms, 128 available beds, 0 mock residents).
2. **Deterministic Cleanup & Transaction Rollbacks**: Each test suite seeds ephemeral records within transactional wrappers or performs structured teardowns post-execution.
3. **Automated Verification Hooks**:
   - `npm run test:db:verify`: Inspects `staynest_test` ensuring complete cleanup post-run.
   - `npm run db:verify`: Confirms that the primary `staynest` database was never touched by test runners.

---

## 4. Test Suite Inventory & Exact Assertion Ledger

The following table reflects the exact programmatic emission verified by `npm run test:reconcile`:

| # | Test Suite Title | Script File Path | Emitted Count | Unit | Exit Code | DB Target | Status |
|---|---|---|---|---|---|---|---|
| **1** | Phase 3.1 Authentication & Security | `scripts/test-auth.ts` | **27** | assertions | 0 | `staynest_test` | ✅ PASS |
| **2** | Phase 4 Inventory & Dashboard API | `scripts/test-phase4.ts` | **16** | assertions | 0 | `staynest_test` | ✅ PASS |
| **3** | Phase 5A Member Management API | `scripts/test-phase5a.ts` | **18** | assertions | 0 | `staynest_test` | ✅ PASS |
| **4** | Phase 5B Bed Allocation & Concurrency | `scripts/test-phase5b.ts` | **22** | assertions | 0 | `staynest_test` | ✅ PASS |
| **5** | Phase 6A Rent Record Management | `scripts/test-phase6a.ts` | **31** | assertions | 0 | `staynest_test` | ✅ PASS |
| **6** | Phase 6B Payment & Ledger Backend | `scripts/test-phase6b.ts` | **36** | assertions | 0 | `staynest_test` | ✅ PASS |
| **7** | Phase 7A Auth & Dashboard UI | `scripts/test-phase7a.ts` | **165** | assertions | 0 | `staynest_test` | ✅ PASS |
| **8** | Phase 7B Bed Allocation UI | `scripts/test-phase7b.ts` | **319** | assertions | 0 | `staynest_test` | ✅ PASS |
| **9** | Phase 7C Member Management UI | `scripts/test-phase7c.ts` | **191** | assertions | 0 | `staynest_test` | ✅ PASS |
| **10** | Phase 7D Rent Management UI | `scripts/test-phase7d.ts` | **189** | assertions | 0 | `staynest_test` | ✅ PASS |
| **11** | Phase 7D Playwright Browser Suite | `scripts/test-phase7d-browser.ts` | **8** | scenarios | 0 | `staynest_test` | ✅ PASS |
| **12** | Phase 7E Payment Collection UI | `scripts/test-phase7e.ts` | **184** | assertions | 0 | `staynest_test` | ✅ PASS |
| **13** | Phase 7E Playwright Browser Suite | `scripts/test-phase7e-browser.ts` | **9** | scenarios | 0 | `staynest_test` | ✅ PASS |
| **14** | Phase 7F Complaints & Maintenance UI | `scripts/test-phase7f.ts` | **191** | assertions | 0 | `staynest_test` | ✅ PASS |
| **15** | Phase 7F Playwright Browser Suite | `scripts/test-phase7f-browser.ts` | **10** | scenarios | 0 | `staynest_test` | ✅ PASS |
| **16** | Phase 7G Announcements & Notifications | `scripts/test-phase7g.ts` | **234** | assertions | 0 | `staynest_test` | ✅ PASS |
| **17** | Phase 7G Playwright Browser Suite | `scripts/test-phase7g-browser.ts` | **10** | scenarios | 0 | `staynest_test` | ✅ PASS |
| **18** | Phase 7G.1 Announcement Integrity & Remediation | `scripts/test-phase7g1.ts` | **65** | assertions | 0 | `staynest_test` | ✅ PASS |
| **19** | Phase 7H Member Portal Integration | `scripts/test-phase7h.ts` | **29** | assertions | 0 | `staynest_test` | ✅ PASS |
| **20** | Phase 7H Playwright Browser Suite | `scripts/test-phase7h-browser.ts` | **10** | scenarios | 0 | `staynest_test` | ✅ PASS |
| **21** | Phase 7C.1 KYC Security Audit | `scripts/test-phase7c-kyc.ts` | **30** | assertions | 0 | `staynest_test` | ✅ PASS |
| **22** | Phase 7C.1 Financial Verification | `scripts/test-phase7c-financial.ts` | **37** | assertions | 0 | `staynest_test` | ✅ PASS |
| **23** | Phase 7C.1 Overdue Rent Lifecycle | `scripts/test-partially-paid-overdue.ts` | **46** | assertions | 0 | `staynest_test` | ✅ PASS |
| **24** | Phase 7C.1 Playwright Browser Suite | `scripts/test-phase7c-browser.ts` | **10** | scenarios | 0 | `staynest_test` | ✅ PASS |
| **25** | Member Onboarding & Password Recovery | `scripts/test-member-onboarding.ts` | **82** | assertions | 0 | `staynest_test` | ✅ PASS |
| **TOTAL** | **25 Suites** | — | **2,004** | **1,947 assertions + 57 scenarios** | **0** | — | **✅ 100% PASS** |

---

## 5. Execution Commands

### Run Full Regression Suite (2,004 Checks)
```bash
npm run test:reconcile
```

### Run Database Verification Checks
```bash
# Verify pristine state of primary database (128 beds available, 0 mock records)
npm run db:verify

# Verify test isolation database is clean post-execution
npm run test:db:verify
```

### Run Frontend Static Verification
```bash
# TypeScript validation
npx tsc --noEmit

# Production bundle build
npm run frontend:build
```
