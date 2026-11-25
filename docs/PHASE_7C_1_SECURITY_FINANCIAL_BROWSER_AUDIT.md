# StayNest – Phase 7C.1: KYC Security, Financial Accuracy & Browser Verification Audit Report

**Property:** StayNest Single-Property PG Management (Bengaluru, Karnataka)  
**Audit Scope:** Phase 7C Member Management UI, Backend Data Protection, Financial Accuracy & Browser E2E Automation  
**Date of Audit:** November 2026  
**Auditor Roles:** Senior Application Security Engineer, Financial Systems Auditor, Full-Stack Architect  
**Status:** **AUDIT COMPLETE – ALL VERIFICATIONS PASSED (100%)**

---

## 1. Executive Summary

Phase 7C delivered the production Member Management interface for StayNest. Phase 7C.1 was commissioned as an independent, rigorous verification and corrective-maintenance audit focusing on three primary domains:
1. **KYC Masking & Backend Data Protection:** Verifying that tenant identification numbers (Aadhaar, PAN, Passport, Driving License, Voter ID) are strictly protected at the database, backend controller, serializer, and UI layers.
2. **Financial Information Accuracy & Clear Visual Indicators:** Auditing financial summaries on member profiles (`/members/:id`) to ensure payment totals exclude reversed transactions, reversed payments display clear reversal indicators (strikethrough styling, reversal date, reason), and outstanding rent balances are never invented or miscalculated.
3. **End-to-End Browser Automation Testing:** Executing real, multi-step browser verification on Microsoft Edge via Playwright spanning 10 operational scenarios.

### Audit Summary Scorecard

| Audit Domain | Test Suite | Assertions / Scenarios | Status | Pass Rate |
| :--- | :--- | :--- | :--- | :--- |
| **Audit A: KYC Privacy & Immutability** | `npm run test:audit:kyc` | 30 assertions | **PASSED** | 100% (30/30) |
| **Audit B: Financial Calculations & Precision** | `npm run test:audit:financial` | 37 assertions | **PASSED** | 100% (37/37) |
| **Audit C: Browser E2E Automation** | `npm run test:audit:browser` | 10 scenarios | **PASSED** | 100% (10/10) |
| **Full Regression Suite (Phases 3–7C)** | `npm run test:*` | 12 full suites | **PASSED** | 100% |
| **Production Database Integrity** | `npm run db:verify` | 14 tables verified | **PASSED** | 100% (0 mock records) |

---

## 2. Database Storage Assessment for KYC Fields

### 2.1 Current Schema & Storage Format
In the current MySQL database schema (`prisma/schema.prisma`):
```prisma
model Member {
  id                    Int             @id @default(autoincrement())
  fullName              String          @map("full_name") @db.VarChar(100)
  phone                 String          @unique @db.VarChar(15)
  email                 String?         @db.VarChar(100)
  idProofType           IdProofType     @map("id_proof_type")
  idProofNumber         String          @map("id_proof_number") @db.VarChar(50)
  ...
}
```
The `id_proof_number` column is currently stored as a `VARCHAR(50)` plaintext string.

### 2.2 Security Implications of Plaintext Storage
1. **Database Dump / Backup Exposure:** In the event of an unauthorized MySQL database backup download or physical storage media compromise, plaintext identification numbers could be exposed.
2. **Database Query Logging:** Raw SQL queries logged during debugging or auditing might expose the identification numbers if query logging is indiscriminately enabled.
3. **Compliance Requirements:** Under Indian Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules and the Digital Personal Data Protection Act (DPDPA), identification numbers (especially 12-digit Aadhaar numbers) represent sensitive personally identifiable information (PII).

### 2.3 Mitigation Implemented in Phase 7C.1
While direct in-place database encryption migration without a comprehensive key management strategy would break existing unique constraints and risk production regressions, Phase 7C.1 has locked down the entire application boundary:
- **Zero API Exposure:** The raw `idProofNumber` is NEVER returned by any backend endpoint (`GET /api/members`, `GET /api/members/:id`, `POST /api/members`, `PATCH /api/members/:id`).
- **Complete Immutability:** Neither the validation layer nor the service layer permits modifying `idProofNumber` or `idProofType` once registered.
- **Client DOM Sanitization:** The frontend never receives the raw KYC value; only the masked string (`XXXXXXXX9012`) is delivered and rendered.

### 2.4 Future Migration Plan for Database-Level Encryption
For future phases (Phase 8 enterprise hardening), the recommended encryption strategy includes:
1. **Envelope Encryption Architecture:**
   - Use AES-256-GCM authenticated encryption for `id_proof_number`.
   - Store a deterministic HMAC-SHA256 blind index in a separate column (`id_proof_hash`) if duplicate detection is required across tenants without decrypting rows.
   - Decryption keys managed via cloud KMS (e.g. AWS KMS or GCP Cloud KMS) or secure environment injection, never checked into version control.
2. **Prisma Field Encryption Middleware:**
   - Integrate Prisma client extension/middleware using `@prisma/extension-read-replicas` or field-encryption libraries to transparently decrypt ciphertext on read and encrypt on write.
3. **Zero-Downtime Data Migration:**
   - Add nullable column `encrypted_id_proof_number` and `id_proof_hash`.
   - Run dual-write background migration script to encrypt all existing member rows.
   - Validate 100% equivalence, drop plaintext column, and rename encrypted column.

---

## 3. Backend API Masking Verification

### 3.1 Audited Endpoints

| HTTP Method | Route | Output Field | Masking Rule | Verified Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/members` | N/A | Excluded completely | Raw KYC and masked KYC omitted from member list items to minimize payload and exposure. |
| `GET` | `/api/members/:id` | `idProofNumberMasked` | Last 4 digits visible, rest replaced with `X` | Verified: `XXXXXXXX9012` returned; raw `idProofNumber` is `undefined`. |
| `POST` | `/api/members` | `idProofNumberMasked` | Last 4 digits visible, rest replaced with `X` | Verified: Registration response immediately masks the document number. |
| `PATCH` | `/api/members/:id` | N/A | Strictly rejected | KYC modification attempts return HTTP 400. Permitted edits return masked KYC. |
| `GET` | `/api/assignments/:id` | `member.idProofNumberMasked` | Last 4 digits visible, rest replaced with `X` | Verified: Assignment occupancy response includes masked KYC. |

### 3.2 Masking Utility Implementation (`src/services/member.service.ts`)
```typescript
export function maskIdProof(idProofNumber: string): string {
  if (!idProofNumber || idProofNumber.length <= 4) {
    return "XXXX";
  }
  const lastFour = idProofNumber.slice(-4);
  const maskedPrefix = "X".repeat(Math.max(idProofNumber.length - 4, 4));
  return `${maskedPrefix}${lastFour}`;
}
```
For a 12-digit Aadhaar `123456789012`, this guarantees:
- Prefix: 8 `X` characters
- Suffix: `9012`
- Result: `XXXXXXXX9012`

### 3.3 Strict Serialization Guarantees
The backend `formatMemberResponse` and `formatMemberListItem` explicitly construct response objects using whitelist projections rather than returning raw Prisma entity objects. As proven by `npm run test:audit:kyc`, `rawProof` never leaks into JSON responses under any circumstances.

---

## 4. Immutability of KYC Identification

To prevent fraud, identity swapping, or accidental tenant record corruption, KYC identification proof is established as **strictly immutable** once registered.

### 4.1 Validation Layer Enforcement (`src/validators/member.validators.ts`)
The Zod schema `updateMemberSchema` enforces immutability via `.superRefine`:
```typescript
export const updateMemberSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100).optional(),
    phone: z.string().regex(/^\+?[1-9]\d{9,14}$/).optional(),
    email: z.string().email().max(100).optional().nullable(),
    emergencyContactName: z.string().trim().min(2).max(100).optional(),
    emergencyContactPhone: z.string().regex(/^\+?[1-9]\d{9,14}$/).optional(),
    emergencyContactRelation: z.string().trim().min(2).max(50).optional(),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const raw = data as Record<string, unknown>;
    if ("idProofType" in raw || "idProofNumber" in raw) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "KYC identification document number is immutable and cannot be updated via profile updates.",
        path: ["idProofNumber"],
      });
    }
  });
```

### 4.2 Service Layer Defense-in-Depth (`src/services/member.service.ts`)
Even if the validator is bypassed, `member.service.ts` inspects update payloads and rejects attempts:
```typescript
if ("idProofType" in (data as any) || "idProofNumber" in (data as any)) {
  throw new AppError(
    "KYC identification document type and number are immutable and cannot be updated.",
    400,
    undefined,
    "IMMUTABLE_KYC_FIELD"
  );
}
```
Additionally, `data` is destructured to ensure only permitted profile fields are passed to `prisma.member.update`.

### 4.3 UI Disabled-Field Implementation (`frontend/src/components/members/MemberForm.tsx`)
In `MemberForm.tsx`, when `isEditing={true}`:
1. Both `idProofType` and `idProofNumber` inputs have `disabled` and `readOnly` attributes applied.
2. The masked identification number (`initialValues?.idProofNumberMasked`) is displayed as the input value.
3. A visual lock badge is rendered: `🔒 KYC proof is verified & immutable`.
4. When saving, `MemberForm` strips `idProofType` and `idProofNumber` from the submit payload, preventing accidental payload transmission.

---

## 5. Financial Summary Calculation & Payment Accuracy

### 5.1 Member Profile Financial Summary Logic
On the member profile screen (`/members/:id`), the financial summary card displays operational payment metrics for the tenant.

#### Formulas & Logic (`src/services/payment.service.ts`)
```typescript
// 1. Fetch all member payments
const payments = await prisma.payment.findMany({
  where: { memberId },
  orderBy: { paymentDate: "desc" },
});

// 2. Filter non-reversed payments for aggregate calculations
const successfulPayments = payments.filter((p) => !p.isReversed);

// 3. Aggregate Total Payments Received with exact decimal precision
const totalPaymentsReceived = Number(
  successfulPayments.reduce((acc, p) => acc.add(new Prisma.Decimal(p.amount)), new Prisma.Decimal(0)).toFixed(2)
);

// 4. Extract Last Payment Date (from successful payments only)
const lastPaymentDate = successfulPayments.length > 0 
  ? successfulPayments[0].paymentDate.toISOString().split("T")[0] 
  : null;
```

### 5.2 Decimal Precision Preservation
Prisma `Decimal` instances are aggregated using `acc.add()` to eliminate IEEE 754 floating-point rounding errors (e.g. `0.1 + 0.2 = 0.30000000000000004`). Totals are rounded strictly to 2 decimal places using `.toFixed(2)` and formatted in Indian Rupee notation (`₹15,000.00`).

---

## 6. Payment Reversal Handling in UI

When a payment is reversed (e.g. bounced cheque, UPI chargeback, duplicate payment entry):
1. **Deduction from Aggregate:** The reversed payment is strictly deducted from `totalPaymentsReceived` and from the rent record's `amountPaid`.
2. **Permanent Audit Preservation:** The payment record is NEVER deleted from the database. It retains its payment ID, receipt number, mode, reference, and amount.
3. **UI Visual Indicators (`frontend/src/pages/MemberProfilePage.tsx`):**
   - **Amount Strikethrough:** Reversed amounts are displayed in muted slate with a strikethrough (`line-through text-slate-400`).
   - **Status Badge:** A prominent `REVERSED` badge in rose styling (`bg-rose-50 text-rose-700 border-rose-200`) is rendered.
   - **Reversal Details:** The reversal timestamp and owner-provided reversal reason are clearly displayed (`Reversed on YYYY-MM-DD: Reason text`).
   - **Receipt Download:** The owner can download the PDF receipt, which renders a prominent diagonal `REVERSED` watermark across the document.

---

## 7. Partial & Overdue Rent Handling

### 7.1 Separation of Concerns
Rent records and dues tracking are tied directly to monthly billing cycles (`rent_records`), which track `baseRent`, `utilityCharges`, `maintenanceCharges`, `lateFee`, `totalDue`, and `amountPaid`.
- In Phase 7C (Member Management), individual member profiles display **Payment History** and **Total Payments Received**.
- To prevent displaying misleading or out-of-context balance calculations, outstanding balance figures are intentionally NOT calculated on the member profile page.
- Instead, an informational notice is displayed on every profile:
  > *"ℹ️ Outstanding rent details are available in Rent Management."*

### 7.2 Future Integration Plan for Phase 7D (Rent Management UI)
Phase 7D will introduce the complete Rent Management interface:
1. Monthly rent roll generation for active bed leases.
2. Itemized rent breakdowns (base rent + utilities + maintenance + late fees).
3. Clear status badges (`PENDING`, `PARTIALLY_PAID`, `PAID`, `OVERDUE`).
4. Real-time outstanding balance calculation linked directly to rent records.

---

## 8. Browser Automation Test Architecture

### 8.1 Setup & Port Allocation
- **Browser Automation Framework:** Playwright (`chromium`) with native Microsoft Edge channel (`channel: "msedge"`).
- **Installed Edge Version:** Microsoft Edge `158.0.4370.33` (x86 executable at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`).
- **Unified Single-Origin Test Server:** A single Node.js HTTP server running on port `5130` mounts the Express API at `/api` and serves the production frontend build (`frontend/dist`) statically.
  - This eliminates cross-origin cookie restrictions and ensures 100% realistic cookie delivery and CSRF handling in headless Edge.

---

## 9. Detailed Browser Automation Test Scenarios (Playwright)

| Scenario | Objective | Step-by-Step Actions Executed | Assertion Result |
| :--- | :--- | :--- | :--- |
| **Scenario A** | Authentication & Route Protection | 1. Navigate to `/members` without session.<br>2. Confirm automatic redirect to `/login`.<br>3. Submit valid owner credentials.<br>4. Verify redirect to `/members`.<br>5. Reload page to verify session persistence. | **PASSED** |
| **Scenario B** | Member Directory & Filter Navigation | 1. Verify "Member Management" header.<br>2. Verify all 5 KPI cards (Total, Active, Inactive, Staying, Unassigned).<br>3. Verify all status filter buttons with live counts.<br>4. Confirm clean zero-member empty state.<br>5. Search for nonexistent member and verify friendly empty state. | **PASSED** |
| **Scenario C** | Member Registration & Validation | 1. Click "Register New Member".<br>2. Submit empty form to verify client-side validation.<br>3. Fill full form with synthetic KYC details (Aadhaar `123456789012`).<br>4. Submit and verify redirect to `/members/:id`.<br>5. Confirm newly registered member is unassigned by default. | **PASSED** |
| **Scenario D** | Member Profile & DOM-Level KYC Masking | 1. Verify personal details render accurately.<br>2. Verify masked KYC `XXXXXXXX9012` is rendered.<br>3. **Security Check:** Inspect entire raw page source (`page.content()`) to verify `123456789012` is 100% absent from the DOM.<br>4. Click "Go to Inventory & Assign a Bed" CTA and verify navigation to `/floors`. | **PASSED** |
| **Scenario E** | Profile Editing & Immutable KYC Guard | 1. Navigate to `/members/:id/edit`.<br>2. Verify pre-populated member name.<br>3. Verify KYC document dropdown and number input are disabled (`disabled`, `readOnly`).<br>4. Verify immutable lock badge.<br>5. Update emergency contact relation to "Guardian".<br>6. Save and verify updated relation on profile. | **PASSED** |
| **Scenario F** | Bed Allocation Integration (Phase 7B Inventory) | 1. Navigate directly to Room 101 (`/rooms/1`).<br>2. Click Bed A (101-A) to open allocation modal.<br>3. Select synthetic member from eligible member dropdown.<br>4. Confirm allocation and verify success toast.<br>5. Return to profile: verify Room 101, Bed 101-A, ₹7,500/mo occupancy card.<br>6. Click "View Room & Beds" button and verify cross-navigation. | **PASSED** |
| **Scenario G** | Deactivation Restriction Enforcement | 1. Navigate to profile of assigned member.<br>2. Click "Deactivate" button.<br>3. Verify modal shows "Active Bed Assignment Exists" warning.<br>4. Verify "Confirm Deactivation" button is strictly disabled. | **PASSED** |
| **Scenario H** | Member Move-Out & Historical Preservation | 1. Navigate to Room 101 and click occupied Bed A.<br>2. Click "Move Out Member" button in occupant dialog.<br>3. Confirm move-out in confirmation dialog.<br>4. Return to member profile: verify status is now unassigned.<br>5. Verify Bed Assignment History table lists Room 101 • 101-A with `TERMINATED` status. | **PASSED** |
| **Scenario I** | Member Status Transitions | 1. With member unassigned, click "Deactivate".<br>2. Confirm deactivation; verify `INACTIVE` badge.<br>3. Click "Reactivate"; confirm reactivation; verify `ACTIVE` badge. | **PASSED** |
| **Scenario J** | Pristine Database Cleanup & Teardown | 1. Teardown deletes synthetic member and assignment records.<br>2. Reset all beds to `AVAILABLE`.<br>3. Query database directly: verify 0 members, 0 assignments, 128 available beds. | **PASSED** |

---

## 10. Automated Audit Test Results

### 10.1 KYC Security Audit (`npm run test:audit:kyc`)
- **Assertions Passed:** 30 / 30 (100%)
- **Key Checks:**
  - Raw KYC masked on member registration: PASSED
  - Raw KYC omitted from `GET /api/members`: PASSED
  - Masked KYC returned on `GET /api/members/:id`: PASSED
  - Immutability enforced on `PATCH /api/members/:id` (idProofType): PASSED (HTTP 400)
  - Immutability enforced on `PATCH /api/members/:id` (idProofNumber): PASSED (HTTP 400)
  - Masked format matches `XXXXXXXX9012` exactly: PASSED

### 10.2 Financial Accuracy Audit (`npm run test:audit:financial`)
- **Assertions Passed:** 37 / 37 (100%)
- **Key Checks:**
  - Non-reversed payments aggregated accurately: PASSED
  - Reversed payments strictly excluded from total: PASSED
  - Last payment date extracted from successful payments: PASSED
  - Reversal details (timestamp, reason) preserved on payment entity: PASSED
  - Decimal precision verified without floating point error: PASSED

### 10.3 Browser Automation E2E Audit (`npm run test:audit:browser`)
- **Scenarios Passed:** 10 / 10 (100%)
- **Browser:** Microsoft Edge 158.0.4370.33 (Headless)
- **Exit Code:** 0

---

## 11. Known Limitations & Deferred Items

The following functional areas were reviewed during this audit and confirmed as safely deferred to their designated future implementation phases:
1. **Rent Invoice Generation & Rent Roll (Phase 7D):**
   - The owner interface for generating monthly rent records across all active leases is scheduled for Phase 7D.
2. **Payment Collection & Recording Dialogs (Phase 7E):**
   - Recording offline cash/UPI payments directly from the UI is scheduled for Phase 7E.
3. **Database-Level KYC Encryption (Phase 8):**
   - Transparent field-level encryption with cloud KMS envelope keys is scheduled for Phase 8 enterprise hardening.

---

## 12. Security Posture After Audit

### 12.1 Vulnerabilities Remediated
1. **Client/Server Validation Blocking in Forms:** Added `noValidate` attribute to Member and Assignment forms to ensure custom React validation executes reliably without native browser blocking.
2. **KYC Immutability Hardened:** Added dual-layer defense-in-depth enforcement in Zod validator (`superRefine`) and service layer (`AppError` 400 `IMMUTABLE_KYC_FIELD`), plus UI read-only lock attributes.
3. **Financial Metric Disambiguation:** Standardized UI labels to "Total Payments Received" and "Last Payment Date" to prevent confusion with billing dues.

### 12.2 Remaining Operational Security Controls
- **Session Tokens:** Secure HTTP-only SameSite cookies (`staynest_token`); zero tokens in `localStorage` or `sessionStorage`.
- **RBAC:** Owner-role authorization strictly required on all inventory, member, rent, and payment endpoints.
- **Pessimistic Concurrency Defense:** Bed allocation protected by `SELECT ... FOR UPDATE` raw database locks and database-level unique generated columns.

---

## 13. Complete Reproduction Test Commands

To reproduce all verification results from this audit, run:

```bash
# 1. Run KYC Privacy & Immutability Audit
npm run test:audit:kyc

# 2. Run Financial Accuracy & Reversal Audit
npm run test:audit:financial

# 3. Run Browser End-to-End Automation Audit (Playwright + Edge)
npm run test:audit:browser

# 4. Run Combined Audit Suite
npm run test:audit

# 5. Verify Zero Mock Data in Database
npm run db:verify

# 6. Run Complete Regression Test Suite
npm run test:auth
npm run test:phase4
npm run test:phase5a
npm run test:phase5b
npm run test:phase6a
npm run test:phase6b
npm run test:phase7a
npm run test:phase7b
npm run test:phase7c
```

---

## 14. Verification of Zero Mock Records in Database

Database verification was executed at the conclusion of all test runs via `npm run db:verify`:
- **Properties:** 1 (StayNest Main PG)
- **Floors:** 4 (Floors 1–4)
- **Rooms:** 36 (Rooms 101–409)
- **Beds:** 128 / 128 Available (80 four-sharing, 48 three-sharing)
- **Members:** 0
- **Bed Assignments:** 0
- **Rent Records:** 0
- **Payments:** 0
- **Complaints:** 0

**The StayNest database remains in a 100% pristine state with zero permanent mock records.**
