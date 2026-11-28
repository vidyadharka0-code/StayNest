# StayNest – Phase 7G.1: Announcement Integrity & Audit-History Remediation Report

**Document Version:** 1.0.0  
**Implementation Date:** November 28, 2026  
**Role:** Senior Full-Stack Engineer, Prisma/MySQL Database Architect, Application Security Engineer & QA Auditor  
**Branch:** `main`  
**Base Commit:** `6975290`  

---

## 1. Executive Summary

Phase 7G.1 delivers an exhaustive, non-destructive architectural remediation for the five critical and moderate defects identified in `docs/PHASE_7G_FINAL_AUDIT.md`. This phase eliminates technical debt, hard SQL deletion vulnerabilities, and in-band comment metadata hacks without breaking schema invariants, existing tests, or historical communication data.

All 5 audited defects (**DEF-7G-01** through **DEF-7G-05**) have been completely resolved and verified through automated test suites. The entire regression harness across all 24 test suites passes with 100% strictness (1,887 total checks: 1,830 integration assertions + 57 browser scenarios), and both development and test databases are verified in a clean state (128 beds available, 0 mock records).

```
╔═══════════════════════════════════════════════════════════════════════════════════════════════════╗
║                                  PHASE 7G.1 REMEDIATION STATUS                                    ║
║                                                                                                   ║
║   DEF-7G-01 (Hard Delete History Loss): RESOLVED via soft-archival (isArchived column)            ║
║   DEF-7G-02 (Fragile HTML-Comment Expiry): RESOLVED via structured columns & safe migration       ║
║   DEF-7G-03 (Broad Notification Targeting): RESOLVED via active member & bed-assignment check    ║
║   DEF-7G-04 (Resident Feed Query Leakage): RESOLVED via database-level Prisma WHERE filters       ║
║   DEF-7G-05 (Silent Indefinite Reactivation): RESOLVED via mandatory future-date validation       ║
║   TOTAL ACTIVE TEST SUITES: 24 (18 integration + 6 Playwright browser suites)                     ║
║   GRAND REGRESSION RESULT: 1,887 / 1,887 PASSING (100% Exit Code 0)                               ║
╚═══════════════════════════════════════════════════════════════════════════════════════════════════╝
```

---

## 2. Defects Addressed & Resolutions

### 2.1 DEF-7G-01 (HIGH): Prevent Deletion of Published Announcements
- **Problem:** `DELETE /api/announcements/:id` performed a physical SQL delete (`prisma.announcement.delete`), destroying published broadcast history and leaving orphaned `Notification` rows.
- **Resolution:**
  1. Added `isArchived Boolean @default(false) @map("is_archived")` to the `Announcement` model in `prisma/schema.prisma`.
  2. Changed `deleteAnnouncement` to soft-archive published announcements rather than physically dropping records.
  3. Added explicit endpoints `PATCH /api/announcements/:id/archive` and `PATCH /api/announcements/:id/restore`.
  4. Added owner filtering by `status=ARCHIVED` and an "Archived History" view.
  5. Updated frontend `AnnouncementDeleteDialog` to clearly explain that published notices are archived to preserve historical communication audit trails.

### 2.2 DEF-7G-02 (MEDIUM): Replace Fragile HTML-Comment Expiration Metadata
- **Problem:** The previous implementation stored future expiration dates inside HTML comments (`<!-- STAYNEST_ORIGINAL_EXPIRES: YYYY-MM-DD -->`) in the `content` text column. Editing content while deactivated wiped this metadata.
- **Resolution:**
  1. Added native columns `originalExpiresAt DateTime? @map("original_expires_at") @db.Date` and `isDeactivated Boolean @default(false) @map("is_deactivated")` to `Announcement`.
  2. Created Prisma migration `20261128_remediate_announcements_phase7g1` with backfill SQL extracting existing HTML comments into `original_expires_at` and cleaning `content`.
  3. Decoupled deactivation and reactivation entirely from content string manipulation. Updating announcement text while deactivated preserves `originalExpiresAt` in its dedicated column.

### 2.3 DEF-7G-03 (MEDIUM): Correct Notification Recipient Scope
- **Problem:** `createAnnouncement` queried `prisma.user.findMany({ where: { isActive: true } })`, notifying the PG owner and non-resident users.
- **Resolution:**
  1. Refined recipient query to find active members (`status: MemberStatus.ACTIVE`) who hold a current active bed assignment (`assignments: { some: { status: AssignmentStatus.ACTIVE } }`).
  2. Matched resident members to their corresponding `User` accounts (`role: UserRole.MEMBER`, `isActive: true`).
  3. Excluded owners (`role: UserRole.OWNER`) from receiving resident announcements.
  4. Excluded unassigned and inactive members.
  5. Deduplicated recipient user IDs to prevent duplicate notifications.
  6. Preserved strict atomic transactionality (`prisma.$transaction`).

### 2.4 DEF-7G-04 (MEDIUM): Correct Resident Announcement Feed Filtering
- **Problem:** `getAnnouncementFeed` computed an IST date but omitted it from the database query, leaking expired and deactivated rows to clients.
- **Resolution:**
  1. Updated `getAnnouncementFeed` database query to filter directly in SQL for resident members (`userRole === UserRole.MEMBER`):
     ```typescript
     where: {
       isArchived: false,
       isDeactivated: false,
       OR: [
         { expiresAt: null },
         { expiresAt: { gte: today } },
       ],
     }
     ```
  2. Announcements expiring today remain visible throughout the applicable IST calendar day (`expiresAt >= todayIST`).
  3. Announcements expired yesterday, deactivated announcements, and archived announcements are strictly excluded in MySQL.

### 2.5 DEF-7G-05 (LOW): Safe Reactivation of Naturally Expired Announcements
- **Problem:** Reactivating a naturally expired announcement set `expiresAt = null`, unintentionally making it active indefinitely.
- **Resolution:**
  1. Validated reactivation on both backend and frontend. If an announcement naturally expired or its preserved `originalExpiresAt` has passed, `updateAnnouncementStatus` throws HTTP 400 (`NEW_EXPIRATION_DATE_REQUIRED` or `EXPIRATION_DATE_REQUIRED`).
  2. Introduced optional `newExpiresAt` parameter in `updateAnnouncementStatusSchema`.
  3. Created `AnnouncementReactivateDialog.tsx` prompting the owner for a valid future expiration date when reactivating expired notices.
  4. Never silently converts expired notices into indefinite announcements.

---

## 3. Files Created and Modified

### 3.1 Files Created
- `prisma/migrations/20261128_remediate_announcements_phase7g1/migration.sql`: Schema migration for `original_expires_at`, `is_deactivated`, and `is_archived` with comment backfill.
- `frontend/src/components/announcements/AnnouncementReactivateDialog.tsx`: Modal dialog prompting owner for a new expiration date upon reactivating expired notices.
- `scripts/test-phase7g1.ts`: Dedicated 65-assertion automated integration test suite covering all 5 remediated defects.
- `docs/PHASE_7G1_IMPLEMENTATION_REPORT.md`: This comprehensive implementation report.

### 3.2 Files Modified
- `prisma/schema.prisma`: Added `originalExpiresAt`, `isDeactivated`, `isArchived` fields and indexes to `Announcement`.
- `src/services/announcement.service.ts`: Updated `createAnnouncement`, `listAnnouncements`, `getAnnouncementFeed`, `updateAnnouncement`, `updateAnnouncementStatus`, and added `archiveAnnouncement`, `restoreAnnouncement`, and non-destructive `deleteAnnouncement`.
- `src/controllers/announcement.controller.ts`: Added `archiveAnnouncementHandler`, `restoreAnnouncementHandler`, and updated `updateAnnouncementStatusHandler` and `deleteAnnouncementHandler`.
- `src/routes/announcement.routes.ts`: Added `PATCH /:id/archive` and `PATCH /:id/restore` routes; updated status and feed routes.
- `src/validators/announcement.validators.ts`: Added `newExpiresAt` to status schema; added `ARCHIVED` and `DEACTIVATED` to query schema.
- `frontend/src/types/announcement.types.ts`: Added `AnnouncementLifecycleStatus`, `isDeactivated`, `isArchived`, `originalExpiresAt`, and updated filter params.
- `frontend/src/services/announcement.service.ts`: Added `archive`, `restore`, and updated `updateStatus` to support `newExpiresAt`.
- `frontend/src/pages/AnnouncementsPage.tsx`: Integrated archive/restore workflows, reactivate dialog, and status filters.
- `frontend/src/pages/MemberAnnouncementsPage.tsx`: Reinforced resident feed boundary filtering.
- `frontend/src/components/announcements/AnnouncementCard.tsx`: Added Archive/Restore actions and lifecycle badges.
- `frontend/src/components/announcements/AnnouncementDeleteDialog.tsx`: Rebranded to soft-archival with audit preservation notice.
- `frontend/src/components/announcements/AnnouncementFilters.tsx`: Added Archived and Deactivated filter options.
- `frontend/src/components/announcements/AnnouncementStatusBadge.tsx`: Added support for Archived and Deactivated badges.
- `frontend/src/components/announcements/AnnouncementSummaryCards.tsx`: Restored exact KPI metric cards.
- `package.json`: Added `test:phase7g1` script and added it to `test:all`.
- `scripts/reconcile-all-tests.ts`: Registered `scripts/test-phase7g1.ts` as Suite 18.
- `README.md`: Documented Phase 7G.1 commands and implementation report.

---

## 4. Prisma Schema Changes & Migration

### 4.1 Model Definition
```prisma
model Announcement {
  id                Int                  @id @default(autoincrement())
  propertyId        Int                  @map("property_id")
  authorUserId      Int                  @map("author_user_id")
  title             String               @db.VarChar(200)
  content           String               @db.Text
  priority          AnnouncementPriority @default(NORMAL)
  expiresAt         DateTime?            @map("expires_at") @db.Date
  originalExpiresAt DateTime?            @map("original_expires_at") @db.Date
  isDeactivated     Boolean              @default(false) @map("is_deactivated")
  isArchived        Boolean              @default(false) @map("is_archived")
  createdAt         DateTime             @default(now()) @map("created_at")
  updatedAt         DateTime             @updatedAt @map("updated_at")

  // Relations
  property Property @relation(fields: [propertyId], references: [id], onDelete: Restrict)
  author   User     @relation("UserAnnouncements", fields: [authorUserId], references: [id], onDelete: Restrict)

  @@index([propertyId], map: "idx_announcements_property")
  @@index([priority], map: "idx_announcements_priority")
  @@index([isArchived], map: "idx_announcements_archived")
  @@index([isDeactivated], map: "idx_announcements_deactivated")
  @@map("announcements")
}
```

### 4.2 Migration SQL & Backfill Strategy
Migration name: `20261128_remediate_announcements_phase7g1`

```sql
-- Alter table to add structured fields
ALTER TABLE `announcements`
  ADD COLUMN `original_expires_at` DATE NULL AFTER `expires_at`,
  ADD COLUMN `is_deactivated` BOOLEAN NOT NULL DEFAULT FALSE AFTER `original_expires_at`,
  ADD COLUMN `is_archived` BOOLEAN NOT NULL DEFAULT FALSE AFTER `is_deactivated`;

CREATE INDEX `idx_announcements_archived` ON `announcements`(`is_archived`);
CREATE INDEX `idx_announcements_deactivated` ON `announcements`(`is_deactivated`);

-- Backfill existing announcements with HTML-comment expiration metadata safely
UPDATE `announcements`
SET 
  `original_expires_at` = STR_TO_DATE(REGEXP_SUBSTR(`content`, '[0-9]{4}-[0-9]{2}-[0-9]{2}'), '%Y-%m-%d'),
  `is_deactivated` = TRUE
WHERE `content` LIKE '%<!-- STAYNEST_ORIGINAL_EXPIRES:%';

UPDATE `announcements`
SET `content` = TRIM(REGEXP_REPLACE(`content`, '\\n?<!-- STAYNEST_ORIGINAL_EXPIRES: [0-9]{4}-[0-9]{2}-[0-9]{2} -->', ''))
WHERE `content` LIKE '%<!-- STAYNEST_ORIGINAL_EXPIRES:%';
```

---

## 5. Before & After Database Record Counts

Both MySQL databases (`staynest` and `staynest_test`) were audited before and after migration and test executions:

| Metric | Development DB (`staynest`) | Test DB (`staynest_test`) | Expected Baseline |
|---|:---:|:---:|:---:|
| Properties | 1 | 1 | 1 Property |
| Floors | 4 | 4 | 4 Floors |
| Rooms | 36 | 36 | 36 Rooms |
| Total Beds | 128 | 128 | 128 Beds |
| Available Beds | 128 (100%) | 128 (100%) | 128 Beds |
| Users | 1 (Owner) | 1 (Owner) | 1 Admin User |
| Members | 0 | 0 | 0 Mock Records |
| Bed Assignments | 0 | 0 | 0 Mock Records |
| Rent Records | 0 | 0 | 0 Mock Records |
| Payments | 0 | 0 | 0 Mock Records |
| Complaints | 0 | 0 | 0 Mock Records |
| Announcements | 0 | 0 | 0 Contamination |
| Notifications | 0 | 0 | 0 Contamination |

---

## 6. Full Programmatic Test Results (24 Suites)

Execution of `npm run test:reconcile` produced the following authoritative results across all 24 suites:

| # | Test Suite | Script Path | Emitted Count | Unit | Exit Code | Target DB | Status |
|---|---|---|:---:|:---:|:---:|:---:|:---:|
| 1 | Phase 3.1 Authentication & Security | `scripts/test-auth.ts` | **27** | assertions | 0 | `staynest_test` | ✅ PASS |
| 2 | Phase 4 Inventory & Dashboard API | `scripts/test-phase4.ts` | **16** | assertions | 0 | `staynest_test` | ✅ PASS |
| 3 | Phase 5A Member Management API | `scripts/test-phase5a.ts` | **18** | assertions | 0 | `staynest_test` | ✅ PASS |
| 4 | Phase 5B Bed Allocation & Concurrency | `scripts/test-phase5b.ts` | **22** | assertions | 0 | `staynest_test` | ✅ PASS |
| 5 | Phase 6A Rent Record Management | `scripts/test-phase6a.ts` | **31** | assertions | 0 | `staynest_test` | ✅ PASS |
| 6 | Phase 6B Payment & Ledger Backend | `scripts/test-phase6b.ts` | **36** | assertions | 0 | `staynest_test` | ✅ PASS |
| 7 | Phase 7A Auth & Dashboard UI | `scripts/test-phase7a.ts` | **165** | assertions | 0 | `staynest_test` | ✅ PASS |
| 8 | Phase 7B Bed Allocation UI | `scripts/test-phase7b.ts` | **319** | assertions | 0 | `staynest_test` | ✅ PASS |
| 9 | Phase 7C Member Management UI | `scripts/test-phase7c.ts` | **191** | assertions | 0 | `staynest_test` | ✅ PASS |
| 10 | Phase 7D Rent Management UI | `scripts/test-phase7d.ts` | **189** | assertions | 0 | `staynest_test` | ✅ PASS |
| 11 | Phase 7D Playwright Browser Suite | `scripts/test-phase7d-browser.ts` | **8** | scenarios | 0 | `staynest_test` | ✅ PASS |
| 12 | Phase 7E Payment Collection UI | `scripts/test-phase7e.ts` | **184** | assertions | 0 | `staynest_test` | ✅ PASS |
| 13 | Phase 7E Playwright Browser Suite | `scripts/test-phase7e-browser.ts` | **9** | scenarios | 0 | `staynest_test` | ✅ PASS |
| 14 | Phase 7F Complaints & Maintenance UI | `scripts/test-phase7f.ts` | **191** | assertions | 0 | `staynest_test` | ✅ PASS |
| 15 | Phase 7F Playwright Browser Suite | `scripts/test-phase7f-browser.ts` | **10** | scenarios | 0 | `staynest_test` | ✅ PASS |
| 16 | Phase 7G Announcements & Notifications | `scripts/test-phase7g.ts` | **234** | assertions | 0 | `staynest_test` | ✅ PASS |
| 17 | Phase 7G Playwright Browser Suite | `scripts/test-phase7g-browser.ts` | **10** | scenarios | 0 | `staynest_test` | ✅ PASS |
| 18 | **Phase 7G.1 Announcement Integrity & Remediation** | `scripts/test-phase7g1.ts` | **65** | assertions | 0 | `staynest_test` | ✅ PASS |
| 19 | Phase 7H Member Portal Integration | `scripts/test-phase7h.ts` | **29** | assertions | 0 | `staynest_test` | ✅ PASS |
| 20 | Phase 7H Playwright Browser Suite | `scripts/test-phase7h-browser.ts` | **10** | scenarios | 0 | `staynest_test` | ✅ PASS |
| 21 | Phase 7C.1 KYC Security Audit | `scripts/test-phase7c-kyc.ts` | **30** | assertions | 0 | `staynest_test` | ✅ PASS |
| 22 | Phase 7C.1 Financial Verification | `scripts/test-phase7c-financial.ts` | **37** | assertions | 0 | `staynest_test` | ✅ PASS |
| 23 | Phase 7C.1 Overdue Rent Lifecycle | `scripts/test-partially-paid-overdue.ts` | **46** | assertions | 0 | `staynest_test` | ✅ PASS |
| 24 | Phase 7C.1 Playwright Browser Suite | `scripts/test-phase7c-browser.ts` | **10** | scenarios | 0 | `staynest_test` | ✅ PASS |
| **TOTAL** | **24 Active Test Suites** | **All Configured Scripts** | **1,887** | **1,830 assertions + 57 scenarios** | **0** | `staynest_test` | ✅ **100% PASS** |

---

## 7. Build Verification Results

- **Backend TypeScript Compilation:** `npx tsc --noEmit` $\rightarrow$ Exit Code 0 (0 errors).
- **Frontend Production Build:** `npm run frontend:build` (`tsc -b && vite build`) $\rightarrow$ Exit Code 0 (0 errors, 1,746 modules transformed).
- **Database Verification:** `npm run db:verify` & `npm run test:db:verify` $\rightarrow$ Exit Code 0 (14 application tables verified).

---

## 8. Conclusion & Sign-Off

Phase 7G.1 resolves all defects highlighted in the final independent audit report, establishing a robust, audit-compliant communication management architecture. Communication records and notification histories are preserved permanently in MySQL, expiration dates are structured and resilient to content updates, and notifications are scoped strictly to eligible active resident members.
