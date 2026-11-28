# StayNest – Phase 7F.1: Test Database Isolation & Safety Implementation Report

**Property:** StayNest Single-Property PG Management (Bengaluru, Karnataka)  
**Document Reference:** Phase 7F.1 Test Database Isolation, Safety Guards & Verification Report  
**Date:** November 2026  
**Auditor / Engineer Roles:** Senior Backend Engineer, Database Reliability Engineer, Application Security Auditor  
**Commit Baseline:** `9b1d7fd` (`feat(phase-7f): add complaints and maintenance management UI`)  
**Branch:** `main`  
**Status:** **COMPLETE & VERIFIED**  

---

## 1. Executive Summary & Objective

In Phase 7F, all 19 automated integration and browser test suites executed against the primary development database (`staynest`) configured in `.env`. While each suite executed cleanups in `finally` blocks, this created an operational hazard: if a test was interrupted mid-flight (`SIGINT`, process kill, uncaught syntax error before teardown), orphaned test records would remain in the development database.

**Phase 7F.1 has achieved complete physical database isolation:**
1. A dedicated local MySQL database named **`staynest_test`** was created and initialized with all Prisma migrations.
2. An isolated, gitignored **`.env.test`** configuration was established.
3. A mandatory, fail-closed preflight safety module (**`scripts/test-preflight.ts`**) was implemented and prepended to all 19 test runner scripts.
4. The preflight module performs two layers of enforcement:
   - **Static Validation:** Ensures `DATABASE_URL` explicitly names `staynest_test`.
   - **Live Runtime Assertion:** Connects to MySQL and queries `SELECT DATABASE() as db;` to verify the active connection pool is bound to `staynest_test`.
   - If the database is missing, malformed, or points to any other database (such as `staynest`), the process aborts immediately with code 1 before executing any test queries or cleanup routines.
5. All 19 test suites were executed via `npm run test:all`. **All 1,359 assertions and browser scenarios passed at 100% against `staynest_test`** with zero connections to `staynest`.
6. The primary development database `staynest` was verified before and after the test execution using `npm run db:verify`: its inventory remains 100% pristine (128 beds available, zero mock records).

---

## 2. Database Configuration & Isolation Architecture

### 2.1 Database Separation
- **Development Database:** `staynest` (Port 3306 on `127.0.0.1`). Dedicated to local development, interactive UI testing, and manual PG administration.
- **Test Database:** `staynest_test` (Port 3306 on `127.0.0.1`). Dedicated strictly to automated test execution.
- **Zero Real Data Copying:** No real resident, KYC, financial, or personal data is ever copied from development to test. The test database is populated strictly with synthetic inventory (1 property, 4 floors, 36 rooms, 128 beds) and 1 synthetic owner account.

### 2.2 Configuration File (`.env.test`)
A dedicated configuration file `.env.test` was created in the project root:
```env
# Dedicated test environment configuration (EXCLUDED FROM GIT)
DATABASE_URL="mysql://root:***@127.0.0.1:3306/staynest_test"
NODE_ENV="test"
PORT="5199"
DISABLE_RATE_LIMIT="true"
JWT_SECRET="staynest-test-jwt-secret-key-min-32-chars-long"
JWT_EXPIRES_IN="7d"
COOKIE_NAME="staynest_token"
CORS_ORIGIN="http://localhost:3000,http://127.0.0.1:3000"
```

### 2.3 Git Exclusion & Credential Sanitization
- Line 26 of `.gitignore` explicitly ignores `.env.test`.
- Running `git check-ignore -v .env.test` confirms:
  ```
  .gitignore:26:.env.test    .env.test
  ```
- Database passwords and connection secrets are strictly masked and excluded from all logs, console outputs, and documentation.

---

## 3. Test Runner Safety Architecture

### 3.1 Preflight Safety Guard (`scripts/test-preflight.ts`)
The preflight safety module enforces fail-closed isolation before any application code, Express routers, or Prisma client singletons are initialized:

```ts
// 1. Explicitly load .env.test with override: true
const result = dotenv.config({ path: envTestPath, override: true });
if (result.error) {
  console.error("\n❌ [CRITICAL SAFETY ABORT] Failed to load .env.test:", result.error.message);
  process.exit(1);
}

// 2. Strict static check: Verify DATABASE_URL target database name is EXACTLY 'staynest_test'
const dbUrl = process.env.DATABASE_URL;
const targetDb = new URL(dbUrl).pathname.replace(/^\//, "");
if (targetDb !== "staynest_test") {
  console.error(`\n❌ [CRITICAL SAFETY ABORT] UNAPPROVED TARGET DATABASE DETECTED: '${targetDb}'`);
  console.error("Automated tests are STRICTLY RESTRICTED to database: 'staynest_test'.");
  process.exit(1);
}

// 3. Set test environment flags
process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

// 4. Live Runtime Assertion: Query MySQL engine directly
const safetyPrisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });
try {
  const rows = await safetyPrisma.$queryRawUnsafe<Array<{ db: string }>>("SELECT DATABASE() as db;");
  if (rows?.[0]?.db !== "staynest_test") {
    console.error(`\n❌ [CRITICAL RUNTIME SAFETY ABORT] Connected MySQL database is '${rows?.[0]?.db}'!`);
    process.exit(1);
  }
} finally {
  await safetyPrisma.$disconnect();
}
```

### 3.2 Preflight Safety Test Proof
To verify that the safety guard cannot be bypassed or accidentally run against `staynest`, a test process was spawned attempting to run `test-auth.ts` with `DATABASE_URL` explicitly overridden to `staynest`:
```
SAFETY VERIFIED: Command failed as expected with code: 1
Output contains abort message: true
[CRITICAL SAFETY ABORT] UNAPPROVED TARGET DATABASE DETECTED: 'staynest'
Automated tests are STRICTLY RESTRICTED to database: 'staynest_test'.
Refusing to execute queries or cleanup on any development or production database.
```

### 3.3 Test Runner Import Integration
Every single one of the 19 test runner scripts in `scripts/` was updated to import `./test-preflight.js` at line 1. Because ES module imports evaluate in declaration order, `test-preflight.js` runs synchronously before `src/app.js` or `src/config/prisma.js` can initialize.

---

## 4. Database Lifecycle Scripts

The following lifecycle scripts were implemented in `package.json`:

```json
"scripts": {
  "db:verify": "tsx scripts/verify-db.ts",
  "test:db:setup": "tsx scripts/setup-test-db.ts",
  "test:db:verify": "tsx scripts/verify-test-db.ts",
  "test:db:reset": "tsx scripts/reset-test-db.ts",
  "test:all": "tsx scripts/test-auth.ts && ... && tsx scripts/test-phase7c-browser.ts"
}
```

### Lifecycle Scripts Detail:
1. **`npm run test:db:setup` (`scripts/setup-test-db.ts`):**
   - Validates that `DATABASE_URL` specifies `staynest_test`.
   - Executes `CREATE DATABASE IF NOT EXISTS staynest_test;` on the MySQL server.
   - Deploys Prisma migrations (`npx prisma migrate deploy`).
   - Seeds baseline synthetic inventory (1 property, 4 floors, 36 rooms, 128 beds) and owner user.
2. **`npm run test:db:verify` (`scripts/verify-test-db.ts`):**
   - Asserts active database connection is `staynest_test`.
   - Validates property, floors, room types, rooms, beds, and admin user counts.
   - Verifies 0 mock records (members, assignments, rent records, payments, complaints).
   - Verifies all 14 application base tables exist in `staynest_test`.
3. **`npm run test:db:reset` (`scripts/reset-test-db.ts`):**
   - Requires explicit execution.
   - Performs static and runtime assertions that target is `staynest_test`.
   - Safely wipes transactional test tables and resets bed statuses to `AVAILABLE`.
4. **`npm run test:all`:**
   - Runs all 19 test suites sequentially.
   - Each suite passes through `test-preflight.ts`.
   - Ordinary test execution **does not drop or recreate** the test database.

---

## 5. Verification Requirements & Exact Execution Results

### 5.1 Step-by-Step Verification Commands Executed
1. `npm run test:db:setup`: Initialized `staynest_test`, deployed 4 migrations, seeded synthetic inventory.
2. `npm run test:db:verify`: Confirmed `staynest_test` has 1 property, 4 floors, 36 rooms, 128 available beds, 0 mock records.
3. `npm run db:verify`: Confirmed `staynest` development database was pristine prior to test run.
4. `npm run test:all`: Executed all 19 test suites.
5. Log inspection of `DATABASE_TARGET`: Verified that all 19 suites output `{"DATABASE_TARGET":"staynest_test"}` and 0 output `staynest`.
6. `npm run test:db:verify`: Confirmed `staynest_test` was cleaned up by test teardowns.
7. `npm run db:verify`: Confirmed `staynest` development database remained 100% untouched.

---

### 5.2 Suite-by-Suite Test Execution Summary Against `staynest_test`

| # | Test Suite | Script Path | Assertion / Scenario Count | Database Target Verified | Result |
| :-: | :--- | :--- | :-: | :-: | :-: |
| 1 | **Phase 3.1 Authentication & Security** | `scripts/test-auth.ts` | 27 / 27 | `staynest_test` | **PASS** |
| 2 | **Phase 4 Room, Bed & Dashboard APIs** | `scripts/test-phase4.ts` | 16 / 16 | `staynest_test` | **PASS** |
| 3 | **Phase 5A Member Management APIs** | `scripts/test-phase5a.ts` | 18 / 18 | `staynest_test` | **PASS** |
| 4 | **Phase 5B Bed Allocation & Concurrency** | `scripts/test-phase5b.ts` | 22 / 22 | `staynest_test` | **PASS** |
| 5 | **Phase 6A Rent Record Management** | `scripts/test-phase6a.ts` | 31 / 31 | `staynest_test` | **PASS** |
| 6 | **Phase 6B Payment & Ledger Backend** | `scripts/test-phase6b.ts` | 36 / 36 | `staynest_test` | **PASS** |
| 7 | **Phase 7A Frontend Authentication UI** | `scripts/test-phase7a.ts` | 135 / 135 | `staynest_test` | **PASS** |
| 8 | **Phase 7B Inventory UI (Floors/Rooms)** | `scripts/test-phase7b.ts` | 289 / 289 | `staynest_test` | **PASS** |
| 9 | **Phase 7C Member Management UI** | `scripts/test-phase7c.ts` | 161 / 161 | `staynest_test` | **PASS** |
| 10 | **Phase 7D Rent Management UI** | `scripts/test-phase7d.ts` | 159 / 159 | `staynest_test` | **PASS** |
| 11 | **Phase 7D Playwright Browser E2E** | `scripts/test-phase7d-browser.ts` | 8 / 8 scenarios | `staynest_test` | **PASS** |
| 12 | **Phase 7E Payment Collection UI** | `scripts/test-phase7e.ts` | 154 / 154 | `staynest_test` | **PASS** |
| 13 | **Phase 7E Playwright Browser E2E** | `scripts/test-phase7e-browser.ts` | 9 / 9 scenarios | `staynest_test` | **PASS** |
| 14 | **Phase 7F Complaints & Maintenance UI** | `scripts/test-phase7f.ts` | 161 / 161 | `staynest_test` | **PASS** |
| 15 | **Phase 7F Playwright Browser E2E** | `scripts/test-phase7f-browser.ts` | 10 / 10 scenarios | `staynest_test` | **PASS** |
| 16 | **Audit: KYC Masking Verification** | `scripts/test-phase7c-kyc.ts` | 30 / 30 | `staynest_test` | **PASS** |
| 17 | **Audit: Financial Reversals & Invariants** | `scripts/test-phase7c-financial.ts` | 37 / 37 | `staynest_test` | **PASS** |
| 18 | **Audit: Overdue Rent Calculations** | `scripts/test-partially-paid-overdue.ts` | 46 / 46 | `staynest_test` | **PASS** |
| 19 | **Audit: Member Browser E2E** | `scripts/test-phase7c-browser.ts` | 10 / 10 scenarios | `staynest_test` | **PASS** |
| — | **TOTALS** | **All 19 Test Suites** | **1,359 / 1,359 (100%)** | **`staynest_test`** | **100% PASS** |

- **Integration / Backend Assertions:** **1,322 assertions** across 15 suites.
- **Playwright Browser E2E Scenarios:** **37 scenarios** across 4 suites (8 in 7D + 9 in 7E + 10 in 7F + 10 in 7C).
- **Total:** **1,359 assertions and scenarios**.
- **Failures / Errors:** **0**.
- **Connections to `staynest` during test run:** **0**.

---

## 6. Development Database Pristine State Verification

Both before and after the complete execution of `npm run test:all`, `npm run db:verify` was executed against the primary development database `staynest`:

```
> staynest@1.0.0 db:verify
> tsx scripts/verify-db.ts

🔍 Running StayNest Database Verification Checks...

[1/8] Properties Count: 1 (Expected: 1)
[2/8] Floors Count: 4 (Expected: 4)
[3/8] Room Types Count: 2 (Expected: 2)
      - Four-Sharing: Sharing=4, Rent=₹7500
      - Three-Sharing: Sharing=3, Rent=₹8000
[4/8] Rooms Count: 36 (Expected: 36)
      - Four-Sharing Rooms (Rooms 1-5): 20 (Expected: 20)
      - Three-Sharing Rooms (Rooms 6-9): 16 (Expected: 16)
[5/8] Total Beds Count: 128 (Expected: 128)
[6/8] Available Beds: 128 / 128 (Expected: 128 initially)
[7/8] Zero Mock Data Verification:
      - Members: 0 (Expected: 0)
      - Active/Past Assignments: 0 (Expected: 0)
      - Rent Records: 0 (Expected: 0)
      - Payments: 0 (Expected: 0)
      - Complaints: 0 (Expected: 0)
[8/9] Administrative User:
      - Found owner ID: 1
      - Name: Vidyadhar K A
      - Email: vidyadharka0@gmail.com
      - Role: OWNER
      - IsActive: true
[9/9] Database Tables Verification (15 base tables found):
      - users: EXISTS
      - properties: EXISTS
      - floors: EXISTS
      - room_types: EXISTS
      - rooms: EXISTS
      - beds: EXISTS
      - members: EXISTS
      - bed_assignments: EXISTS
      - rent_records: EXISTS
      - payments: EXISTS
      - complaints: EXISTS
      - complaint_updates: EXISTS
      - announcements: EXISTS
      - notifications: EXISTS

🎉 ALL 14 DATABASE TABLES & VERIFICATION CHECKS PASSED PERFECTLY!
```

**Finding:** Zero synthetic records, mock members, temporary allocations, rent records, payments, or complaints were inserted into the development database.

---

## 7. KYC Storage Security Limitation

As audited and documented in Phase 7F and reinforced in Phase 7F.1:
1. **Plaintext Storage Limitation:**  
   The field `id_proof_number` in the MySQL table `members` (`prisma/schema.prisma` L213) remains stored in **plaintext**.
2. **Current Protection Scope:**  
   The application protects identification numbers across HTTP wire payloads and frontend DOM rendering using `maskIdProof()` (`XXXXXXXX1234`).
3. **Mandatory Production Policy:**  
   - Real resident KYC information (Aadhaar cards, PAN cards, passport numbers) **must never be entered** into StayNest until envelope encryption with AES-256-GCM and dedicated KMS key management are implemented.
   - This phase does not claim production readiness or DPDP Act legal compliance for PII data at rest.

---

## 8. Git Status & Changed Files

Inspection of `git status` confirms:
- **Modified Tracked Files:**
  - `package.json`: Added `test:db:setup`, `test:db:verify`, `test:db:reset` lifecycle scripts.
  - `src/config/env.ts`: Added test environment `.env.test` loading guard.
  - 19 test runner scripts in `scripts/`: Added `import "./test-preflight.js";` at line 1.
- **Untracked New Files:**
  - `scripts/test-preflight.ts`: Fail-closed database isolation safety guard.
  - `scripts/setup-test-db.ts`: Setup script for `staynest_test`.
  - `scripts/verify-test-db.ts`: Verification script for `staynest_test`.
  - `scripts/reset-test-db.ts`: Explicit reset script for `staynest_test`.
  - `docs/PHASE_7F_FINAL_VERIFICATION_CORRECTION.md`: Arithmetic reconciliation report.
  - `docs/PHASE_7F_1_TEST_DATABASE_ISOLATION_REPORT.md`: This report.
- **Excluded / Ignored Files:**
  - `.env.test`: Verified gitignored.
- **Remote:** Unpushed (`git push` has not been run).

---

## 9. Final Phase 7F.1 Verdict

### Status: **COMPLETE, ISOLATED & FULLY VERIFIED**

1. **Dedicated Database:** `staynest_test` is active and isolated.
2. **Fail-Closed Preflight:** Automated tests are physically and programmatically prevented from targeting `staynest`.
3. **100% Pass Rate:** All 1,359 assertions and browser scenarios pass against `staynest_test`.
4. **Development State Preserved:** `staynest` remains pristine with 128 available beds and zero mock data.
5. **No Secrets Committed:** `.env.test` is ignored.

Awaiting user direction before proceeding to any subsequent phase.
