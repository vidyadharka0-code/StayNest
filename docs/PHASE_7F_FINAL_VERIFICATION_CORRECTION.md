# StayNest – Phase 7F Final Verification & Audit Correction Report

**Property:** StayNest Single-Property PG Management (Bengaluru, Karnataka)  
**Document Reference:** Phase 7F Final Verification, Test Count Arithmetic Correction & Security Audit  
**Date:** November 2026  
**Auditor Roles:** Senior Software Auditor, Database Security Engineer, Test Automation Architect  
**Audit Target Commit:** `9b1d7fd` (`feat(phase-7f): add complaints and maintenance management UI`)  
**Previous Baseline Commit (Phase 7E):** `87bda5f` (`feat(phase-7e): add payment collection management UI`)  
**Branch:** `main` (clean working tree, zero uncommitted code changes)  
**Final Status:** **APPROVED WITH DOCUMENTED LIMITATIONS**  

---

## 1. Executive Summary & Audit Context

This document provides the definitive verification, mathematical reconciliation, and security evaluation of the StayNest application following the implementation of **Phase 7F – Complaints & Maintenance Management UI**.

All verification procedures were performed directly against the active codebase, Git history, local MySQL 8.0 instance, and terminal outputs from the execution of the full regression suite (`npm run test:all`) and database verification check (`npm run db:verify`).

### Key Audit Findings:
1. **Mathematical Reconciliation of Regression Suite:**
   - The discrepancy between the previously claimed **1,310** total and the arithmetic sum of **1,360** (and actual terminal total of **1,359**) has been completely investigated and explained.
   - The previous report contained a clerical mental subtraction typo ($1,360 - 50 = 1,310$, deriving $+207$ instead of $+256$ over baseline $1,103$).
   - The actual live execution of all 19 test suites in `npm run test:all` executes **1,322 backend/integration assertions** and **37 Playwright browser scenarios**, yielding an exact total of **1,359 passed assertions and scenarios (100% pass rate, 0 failures)**.
2. **Database Isolation Findings:**
   - All tests currently execute against the primary development database (`DATABASE_URL=mysql://.../staynest`). The database `staynest_test` does not currently exist.
   - Isolation is maintained through synthetic test record identifiers and strict `try ... finally` teardown cleanup blocks.
   - While effective under normal test completion, running tests against the development database poses risks of leftover orphan records if tests are aborted mid-flight. A formal isolation architecture plan for `staynest_test` with pre-flight database name assertions is detailed in Section 4.
3. **KYC Storage & Encryption Audit:**
   - `idProofNumber` is stored as **plaintext** `VARCHAR(50)` in the MySQL `members` table (`prisma/schema.prisma` line 213).
   - Application-level masking (`maskIdProof` returning `XXXXXXXX1234`) successfully protects the network wire and browser DOM, but the database itself lacks encryption at rest.
   - Envelope encryption using AES-256-GCM is documented as a mandatory security requirement before production onboarding of real tenant identification documents.
4. **Complaint & Notification Regression:**
   - Full lifecycle status transitions (`OPEN` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `RESOLVED` $\rightarrow$ `CLOSED`), automated `resolvedAt` timestamp tracking, owner notification generation with real numeric IDs, and strict user-scoped notification read permissions are fully verified.
5. **Database & Git Integrity:**
   - Development database verified pristine: 1 property, 4 floors, 36 rooms, 128 beds (all 128 `AVAILABLE`), 0 mock records.
   - Git HEAD is `9b1d7fd` on branch `main`; no migrations created; no unauthorized files committed.

---

## 2. Regression Test Arithmetic Correction

### 2.1 The Discrepancy Explained
In the previous Phase 7F audit report:
- The narrative claimed **1,310** total assertions.
- Summing the numbers transcribed in the audit table yielded **1,360**.
- The Phase 7F implementation report had originally stated **787**.
- The Phase 7E baseline was **1,103**.

### 2.2 Root Causes Identified
1. **Origin of "787":**
   The Phase 7F implementation report author manually counted high-level test blocks/sections (e.g., 13 test blocks for `test-auth.ts`, 35 for 7A, 37 for 7B, 43 for 7C, 119 for 7D, 144 for 7E, 14 for KYC, 15 for financial), which sum to 787, rather than the terminal-emitted assertion totals.
2. **Origin of "1,310" vs "1,360":**
   The author of the audit report miscalculated the growth over Phase 7E:
   $$\text{Baseline} = 1,103$$
   The author calculated $1,103 + 207 = 1,310$, instead of the true increase:
   $$1,103 + 256 = 1,359$$
   The difference ($1,360 - 50 = 1,310$) was a clerical subtraction error.
3. **Table Discrepancies in the Previous Audit Document:**
   - Suite 11 (`scripts/test-phase7d-browser.ts`): The table recorded 9 scenarios (stating Scenarios A–I). Inspection of `scripts/test-phase7d-browser.ts` lines 45–54 confirms there are exactly **8 scenarios (Scenarios A through H)**.
   - Suite 17 (`scripts/test-phase7c-financial.ts`): The table bolded `15` in the count column (the 15 workflow steps), but noted in prose that 37 assertions were emitted. When adding the table using the true assertion count (37) with the table's listed 9 for 7D browser:
     $$27 + 16 + 18 + 22 + 31 + 36 + 135 + 289 + 161 + 159 + 9 + 154 + 9 + 161 + 10 + 30 + 37 + 46 + 10 = \mathbf{1,360}$$
   - When using the true terminal output for Suite 11 (8 scenarios):
     $$27 + 16 + 18 + 22 + 31 + 36 + 135 + 289 + 161 + 159 + 8 + 154 + 9 + 161 + 10 + 30 + 37 + 46 + 10 = \mathbf{1,359}$$

---

## 3. Suite-by-Suite Test Execution & Baseline Comparison

The complete regression test suite (`npm run test:all`) was executed in full. Below is the verified suite-by-suite breakdown comparing Phase 7E baseline against actual Phase 7F terminal output:

| # | Test Suite | Script Path | Phase 7E Baseline | Phase 7F Erroneous Report Value | Actual Emitted Count (Phase 7F Live Run) | Suite Type | Status |
| :-: | :--- | :--- | :-: | :-: | :-: | :--- | :---: |
| 1 | **Phase 3.1 Authentication & Security** | `scripts/test-auth.ts` | 27 | 13 | **27** | Integration | PASS |
| 2 | **Phase 4 Room, Bed & Dashboard APIs** | `scripts/test-phase4.ts` | 16 | 18 | **16** | Integration | PASS |
| 3 | **Phase 5A Member Management APIs** | `scripts/test-phase5a.ts` | 18 | 16 | **18** | Integration | PASS |
| 4 | **Phase 5B Bed Allocation & Concurrency** | `scripts/test-phase5b.ts` | 22 | 22 | **22** | Integration | PASS |
| 5 | **Phase 6A Rent Record Management** | `scripts/test-phase6a.ts` | 31 | 30 | **31** | Integration | PASS |
| 6 | **Phase 6B Payment & Ledger Backend** | `scripts/test-phase6b.ts` | 36 | 36 | **36** | Integration | PASS |
| 7 | **Phase 7A Frontend Authentication UI** | `scripts/test-phase7a.ts` | 118 | 35 | **135** | Integration / Static | PASS |
| 8 | **Phase 7B Inventory UI (Floors/Rooms)** | `scripts/test-phase7b.ts` | 272 | 37 | **289** | Integration / Static | PASS |
| 9 | **Phase 7C Member Management UI** | `scripts/test-phase7c.ts` | 144 | 43 | **161** | Integration / Static | PASS |
| 10 | **Phase 7D Rent Management UI** | `scripts/test-phase7d.ts` | 142 | 119 | **159** | Integration / Static | PASS |
| 11 | **Phase 7D Playwright Browser E2E** | `scripts/test-phase7d-browser.ts` | 8 | 9 | **8** | Browser E2E (A–H) | PASS |
| 12 | **Phase 7E Payment Collection UI** | `scripts/test-phase7e.ts` | 137 | 144 | **154** | Integration / Static | PASS |
| 13 | **Phase 7E Playwright Browser E2E** | `scripts/test-phase7e-browser.ts` | 9 | 9 | **9** | Browser E2E (A–I) | PASS |
| 14 | **Phase 7F Complaints & Maintenance UI** | `scripts/test-phase7f.ts` | — | 161 | **161** | Integration / Static | PASS |
| 15 | **Phase 7F Playwright Browser E2E** | `scripts/test-phase7f-browser.ts` | — | 10 | **10** | Browser E2E (A–J) | PASS |
| 16 | **Audit: KYC Masking Verification** | `scripts/test-phase7c-kyc.ts` | 30 | 14 | **30** | Integration | PASS |
| 17 | **Audit: Financial Reversals & Invariants** | `scripts/test-phase7c-financial.ts` | 37 | 15 | **37** | Integration | PASS |
| 18 | **Audit: Overdue Rent Calculations** | `scripts/test-partially-paid-overdue.ts` | 46 | 46 | **46** | Integration | PASS |
| 19 | **Audit: Member Browser E2E** | `scripts/test-phase7c-browser.ts` | 10 | 10 | **10** | Browser E2E (A–J) | PASS |
| — | **TOTALS** | **All 19 Test Suites** | **1,103** | **787** | **1,359** | **Full Suite** | **100% PASS** |

### 3.1 Sub-Category Summary
- **Backend / Integration Assertions (15 Suites):** **1,322 assertions**
- **Playwright Browser E2E Scenarios (4 Suites):** **37 scenarios**
  - Phase 7D Browser: 8 scenarios (A through H)
  - Phase 7E Browser: 9 scenarios (A through I)
  - Phase 7F Browser: 10 scenarios (A through J)
  - Phase 7C Browser: 10 scenarios (A through J)
- **Grand Total:** **1,359 passed assertions & scenarios**
- **Net Growth over Phase 7E Baseline:** $+256$ ($1,359 - 1,103$)
  - $+171$ from newly implemented Phase 7F suites (161 integration + 10 browser)
  - $+85$ from dynamic security scanning (+17 frontend files scanned across suites 7A, 7B, 7C, 7D, 7E)

---

## 4. Database Isolation Findings & Architecture Recommendations

### 4.1 Current Test Database Configuration
1. **Target Database URL:**
   Tests load `.env`, which specifies:
   ```
   DATABASE_URL="mysql://root:Vidd%4018@127.0.0.1:3306/staynest"
   NODE_ENV="development"
   ```
2. **Database Existence Check:**
   A query executed against MySQL confirms that `staynest` is the only active application database. **`staynest_test` does not currently exist.**
3. **Current Isolation Mechanism:**
   - Every test creates synthetic entities with unique identifiers (e.g., `memberId`, `complaintId`, `rentId`).
   - Cleanup is handled programmatically in `finally` blocks:
     ```ts
     try {
       // execute test steps...
     } finally {
       // delete synthetic records in reverse foreign key order
       await prisma.complaintUpdate.deleteMany({ where: { complaintId: syntheticId } });
       await prisma.complaint.deleteMany({ where: { id: syntheticId } });
       await prisma.bed.update({ where: { id: targetBedId }, data: { status: BedStatus.AVAILABLE } });
     }
     ```
   - Running `npm run db:verify` immediately after `npm run test:all` confirms that 100% of test data was cleaned up: 0 members, 0 assignments, 0 rent records, 0 payments, 0 complaints, and 128 / 128 beds available.

### 4.2 Risks of Testing on Primary Development Database
1. **Abrupt Termination / Orphaned Data:** If a test execution is killed abruptly (`SIGINT`, process termination, system reboot) prior to `finally` execution, synthetic records remain in `staynest`, contaminating development state.
2. **Concurrent Operation Collisions:** If an administrator or developer is testing the web application manually while automated test suites execute, resource state (such as Bed 101-A availability) will temporarily conflict.
3. **Destructive Operation Hazards:** Future test additions that test table resets, truncates, or schema migrations could inadvertently wipe development configurations.

### 4.3 Proposed Concrete Plan for Dedicated `staynest_test` Database

To achieve true database isolation without affecting development data:

1. **Create Dedicated Environment File (`.env.test`):**
   ```env
   DATABASE_URL="mysql://root:Vidd%4018@127.0.0.1:3306/staynest_test"
   NODE_ENV="test"
   DISABLE_RATE_LIMIT="true"
   ```
2. **Implement Pre-Flight Database Name Assertion:**
   In a shared test setup utility (e.g. `scripts/test-preflight.ts`) imported by all test suites:
   ```ts
   export function assertTestDatabase() {
     const dbUrl = process.env.DATABASE_URL || '';
     const dbName = dbUrl.split('/').pop()?.split('?')[0];
     if (!dbName || !dbName.endsWith('_test')) {
       console.error(`\n❌ CRITICAL SAFETY ERROR: Test attempted against non-test database: '${dbName}'`);
       console.error(`Tests must strictly target a database ending with '_test' (e.g. staynest_test).\n`);
       process.exit(1);
     }
   }
   ```
3. **Database Lifecycle Scripts in `package.json`:**
   ```json
   "test:db:create": "mysql -u root -p -e 'CREATE DATABASE IF NOT EXISTS staynest_test;'",
   "test:db:migrate": "dotenv -e .env.test -- prisma migrate deploy",
   "test:db:seed": "dotenv -e .env.test -- prisma db seed",
   "test:db:setup": "npm run test:db:create && npm run test:db:migrate && npm run test:db:seed",
   "test:isolated": "dotenv -e .env.test -- npm run test:all"
   ```

---

## 5. KYC Storage & Encryption Audit

### 5.1 Current Implementation State
- **Prisma Schema Definition (`prisma/schema.prisma` L213):**
  ```prisma
  model Member {
    ...
    idProofType   String       @default("Aadhaar") @map("id_proof_type") @db.VarChar(50)
    idProofNumber String       @map("id_proof_number") @db.VarChar(50)
    ...
  }
  ```
- **Storage Mode:** **Plaintext** in MySQL database table `members`.
- **Wire & UI Masking:**
  Application controllers format outgoing member records using `maskIdProof()`:
  - Input: `456789012345`
  - Output wire field: `idProofNumberMasked: "XXXXXXXX2345"`
  - The raw `idProofNumber` property is stripped from all API responses (`formatMemberResponse`, `formatComplaintResponse`).
  - Network and DOM inspection verifies raw IDs are never exposed over the wire or rendered into HTML elements.

### 5.2 Security Risk Evaluation
While network transmission and frontend rendering are secure against casual inspection or frontend XSS token interception, storing government identification numbers in plaintext at the database layer poses regulatory and security risks:
1. Database dumps, offline backups, and replication logs contain plaintext Aadhaar / identification numbers.
2. Database administrators or compromised database credentials expose resident PII in cleartext.
3. Non-compliance with DPDP Act (India) guidelines regarding sensitive personal data at rest.

### 5.3 Production Encryption Roadmap (Envelope Encryption)
Before deploying StayNest to production with real tenant documents, the following encryption-at-rest pattern must be implemented:
1. **Ciphertext & Initialization Vector Storage:**
   Modify `prisma/schema.prisma`:
   ```prisma
   idProofNumberEncrypted  String?  @map("id_proof_number_encrypted") @db.Text
   idProofNumberIv         String?  @map("id_proof_number_iv") @db.VarChar(64)
   idProofNumberTag        String?  @map("id_proof_number_tag") @db.VarChar(64)
   idProofNumberHash       String?  @map("id_proof_number_hash") @db.VarChar(64) // HMAC blind index for lookups
   idProofNumberMasked     String   @map("id_proof_number_masked") @db.VarChar(50)
   ```
2. **Cryptographic Algorithm:**
   Use AES-256-GCM with a 96-bit random IV and 128-bit authentication tag.
3. **Key Management:**
   Store master encryption keys in an external Key Management Service (AWS KMS, GCP Cloud KMS, or HashiCorp Vault) or hardware security module; never in codebase or database.

---

## 6. Complaint & Notification Regression Verification

### 6.1 Complaint Lifecycle Transitions
Verified via `scripts/test-phase7f.ts` and `scripts/test-phase7f-browser.ts`:
- **Allowed States:** `OPEN` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `RESOLVED` $\rightarrow$ `CLOSED`.
- **Reopening Ticket:** Moving from `RESOLVED` back to `OPEN` or `IN_PROGRESS` operates cleanly and clears `resolvedAt` back to `null`.
- **Automated Timestamping:** Transitioning to `RESOLVED` or `CLOSED` sets `resolvedAt` to `new Date()`.
- **Audit Trails:** Each status transition appends an immutable entry to `complaint_updates` recording author ID, comment, status transition, and timestamp.

### 6.2 Notification Dispatch & Action URLs
- When a complaint is submitted, `createComplaint` queries active PG owners (`role: OWNER, isActive: true`) and generates a `NotificationType.NEW_COMPLAINT` record within the same transaction.
- **Action URL:** Formatted as `/complaints/:id` using the real integer ID of the generated complaint.
- **Scoping & Authorization:**
  - `GET /api/notifications` returns records strictly where `userId === authenticatedUser.id`.
  - `PATCH /api/notifications/:id/read` verifies ownership and returns `404 NOTIFICATION_NOT_FOUND` if a user attempts to mark another user's notification.
  - `POST /api/notifications/read-all` updates unread notifications strictly scoped to the caller.

### 6.3 Filtering, Search & Pagination
- **Search:** Case-insensitive match on title, description, resident name, and room number.
- **Filters:** Category, priority, status, roomId, memberId, and isMaintenance flags.
- **Pagination:** Structured envelopes returning `records`, `total`, `page`, `limit`, and `totalPages`.

---

## 7. Database Verification (`npm run db:verify`)

Execution of `npm run db:verify` produced the following pristine verification output:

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

---

## 8. Git & Change Verification

1. **Current Commit:** `9b1d7fd` (`feat(phase-7f): add complaints and maintenance management UI`)
2. **Previous Commit:** `87bda5f` (`feat(phase-7e): add payment collection management UI`)
3. **Current Branch:** `main`
4. **Working Tree:** Clean (no modified tracked files; zero uncommitted application code).
5. **Sensitive Files:** No `.env`, secret keys, credentials, or build directories committed.
6. **Remote Repository:** Zero pushes executed to remote (`git push` has not been run).

---

## 9. Remaining Risks & Operational Limitations

1. **Development Database Shared by Test Suite:**
   As detailed in Section 4, tests currently execute against the development database `staynest`. While tear-downs clean up 100% of data during normal test runs, implementing the `staynest_test` isolation plan is strongly recommended prior to multi-developer collaboration.
2. **KYC Plaintext Storage at Rest:**
   As detailed in Section 5, `idProofNumber` is masked on the network wire and UI, but remains unencrypted in the MySQL table. Field-level encryption must be implemented prior to storing real resident documents.
3. **Tenant Portal Scope:**
   In Phase 7F, complaint registration is implemented through the owner portal on behalf of residents. Resident self-service submission will be implemented when dedicated tenant portal access is built.
4. **In-App Polling vs Push Notifications:**
   Owner notifications are delivered via authenticated REST polling upon page load and route changes. WebSockets/SSE push and external channels (SMS, WhatsApp, email) are future operational enhancements.

---

## 10. Final Phase 7F Verdict

### Status: **APPROVED WITH DOCUMENTED LIMITATIONS**

### Rationale:
- **Test Arithmetic Reconciled:** The arithmetic discrepancy is 100% resolved. The active test suite contains **1,359 passing assertions and browser scenarios** across 19 suites (1,322 backend/integration + 37 browser scenarios).
- **Backend & Frontend Functionality Intact:** Complaint tracking, maintenance tracking, lifecycle updates, notifications, and security boundaries operate without defect.
- **Database Preserved:** Live database contains 1 property, 4 floors, 36 rooms, 128 available beds, and zero mock transactions.
- **Documented Limitations:** Database isolation recommendations and KYC encryption requirements are formally recorded for production deployment.
- **Phase 7F is complete, verified, and approved.** Phase 8 may proceed upon user direction.
