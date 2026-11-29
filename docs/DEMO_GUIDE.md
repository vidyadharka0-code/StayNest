# StayNest – Recruiter & Evaluator Demonstration Guide

## 1. Executive Demonstration Overview

Welcome to the **StayNest PG Management System** demonstration walkthrough. This guide is crafted specifically for technical hiring managers, software architects, recruiters, and engineering evaluators.

**Demonstration Duration**: 10 to 15 minutes  
**Target Market**: Bengaluru, Karnataka, India  
**Key Architectural Highlights**:
- High-performance React Bits Pro Vapor Type typography and ASCII Stream WebGL particle canvas on `/`
- Sub-96 kB entry bundle with route-level code splitting (Three.js isolated from initial preload)
- Zero-overbooking MySQL 8.0 stored virtual generated columns (`active_bed_id`, `active_member_id`)
- Immutable financial ledger with atomic payment reversals and pessimistic row locking
- Zero client-side token exposure (Single secure HTTP-only cookie with `tokenVersion` invalidation)
- Automated cryptographic member onboarding & password recovery workflow with anti-enumeration guards
- 25 regression suites with 1,976 passing verifications (1,919 integration assertions + 57 Playwright end-to-end browser scenarios)

---

## 2. Environment Preparation & Local Launch

### Step 1: Verify Prerequisites
Ensure Node.js ($\ge 18$) and MySQL 8.0 are running.

### Step 2: Confirm Database Clean Slate
Ensure the database is in its pristine baseline state (128 beds available, zero mock residents):
```bash
npm run db:verify
```

### Step 3: Launch Full-Stack Application
Start both backend API server and frontend Vite development server:
```bash
npm run dev
```
- **Frontend URL**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000`

---

## 3. Demo Persona Credentials

| Persona | Role | Dedicated Login URL | Email | Password | Primary Objective |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Priya Sharma** | `OWNER` | `http://localhost:5173/login` | `owner@staynest.com` | `Owner@123` | Property administration, bed allocation, financial ledger, complaints resolution desk |
| **Rajesh Kumar** | `MANAGER` | `http://localhost:5173/login` | `manager@staynest.com` | `Manager@123` | Day-to-day operations, room inspection, payment receipting |
| **Demo Resident** | `MEMBER` | `http://localhost:5173/member/login` | *Created dynamically during demo* | *Set during onboarding* | Self-service bills, payment ledger, ticket submission, announcements |

---

## 4. Step-by-Step Demonstration Script (10–15 Minutes)

### Phase 1: High-Performance Opening Experience (2 Minutes)
1. Navigate to `http://localhost:5173/`.
2. **Observe**:
   - Atmospheric hero canvas featuring React Bits Pro **Vapor Type** condensing typography and a WebGL **ASCII Stream** particle funnel.
   - Smooth particle flow and responsive dark aesthetic.
   - Reduced-motion accessibility detection (`prefers-reduced-motion`) which gracefully presents static typography.
   - Direct navigation link to sign in.
3. **Architecture Note to Evaluator**:
   - `OpeningPage` and Three.js (`vendor-three`, 517 kB) are 100% lazy-loaded via `React.lazy()`.
   - Visiting `/login` or administrative routes preloads zero Three.js code, keeping the initial payload under 96 kB!
4. Click **"Enter StayNest"** or **"Sign In"** to navigate to `/login`.

---

### Phase 2: Administrative Authentication & Dashboard (2 Minutes)
1. Sign in as `owner@staynest.com` / `Owner@123` via the dedicated Owner Login portal (`/login`).
   *(Note: attempting to sign in with a resident account here safely redirects to the resident portal).*
2. **Inspect Session Security**:
   - Open Chrome DevTools $\rightarrow$ Application $\rightarrow$ Local Storage. Note that it is **completely empty**!
   - Navigate to Application $\rightarrow$ Cookies. Note `staynest_token` is stored with `HttpOnly`, `SameSite=Lax`.
3. **Observe Redesigned Owner Operations Dashboard**:
   - **8 Live KPI Cards**: Total Floors (4), Total Rooms (36), Total Beds (128), Occupied Beds, Available Beds, Occupancy Rate %, Monthly Collections, and Outstanding Balance.
   - **Visual Occupancy Bar & Room Type Distribution**: Visual progress bar tracking occupancy along with breakdown by room sharing (4-Sharing vs 3-Sharing rooms and beds).
   - **Monthly Financial Overview**: Clean billing status badge (`ACTIVE_BILLING`), total billed, collected, and outstanding amounts.
   - **Recent Payments Ledger**: Compact table of recent transactions with resident name, method, timestamp, and status badge.
   - **Complaints & Maintenance Overview**: Status distribution (Open, In Progress, Resolved, Urgent) and list of recent maintenance tickets.
   - **Operational Quick Actions**: Direct shortcuts to Floors, Member Onboarding, Rent Roll, Payments Ledger, and Complaints Resolution Desk.

---

### Phase 3: Visual Bed Matrix & Overbooking Prevention (3 Minutes)
1. Navigate to **Rooms & Beds** (`/rooms`).
2. Filter by **Floor 2** and room type **AC**.
3. Select Room **201** (Triple Sharing, Beds 201-A, 201-B, 201-C).
4. **Key Technical Highlight – Stored Virtual Generated Columns**:
   - Explain how MySQL stored generated columns (`active_bed_id = IF(status = 'ACTIVE', bed_id, NULL)`) prevent double-booking at the database engine level via unique index `uq_active_bed`.
   - Even if two managers submit allocations concurrently on the exact same millisecond, MySQL guarantees exactly one succeeds and the other receives `ER_DUP_ENTRY` / Prisma `P2002`.

---

### Phase 4: Resident Onboarding & Account Activation Workflow (3 Minutes)
1. Navigate to **Members** (`/members`) $\rightarrow$ Click **"Register New Resident"**.
2. Enter resident details:
   - Full Name: `Aarav Mehta`
   - Email: `aarav.mehta@example.com`
   - Phone: `9876543210`
   - KYC Document: `Aadhaar Card`
   - Aadhaar Number: `5566-7788-9900`
3. Click **Save Resident**.
4. **Observe Automated Onboarding & Status Management**:
   - The member is created and automatically provisioned with a portal user in `PENDING_ACTIVATION` state.
   - A single-use 24-hour activation link is dispatched via email (captured in dev/test preview).
   - In the Member Directory (`/members`), notice the **Portal Account** column displaying the `Pending Activation` badge.
   - Click the **Manage Portal Account** key icon to inspect lifecycle options: *Resend Invitation*, *Revoke Link*, and invitation timestamps.
5. **Demonstrate Resident Account Activation**:
   - Open the activation link `/member/activate?token=...`.
   - Observe resident name, masked email (`aa***a@example.com`), live password complexity indicators (8+ chars, uppercase, lowercase, number, special char), and confirm password match verification.
   - Set password and click **"Activate Account & Continue"**.
   - Notice the single-use token is consumed in an atomic transaction and the user transitions to `ACTIVE`. Attempting to refresh or reuse the link is immediately rejected with `TOKEN_ALREADY_USED`.
6. **Demonstrate Password Recovery & Session Revocation**:
   - Navigate to `/member/login` $\rightarrow$ Click **"Forgot Password?"**.
   - Submit `aarav.mehta@example.com` $\rightarrow$ Observe anti-enumeration generic confirmation alert.
   - Open the 30-minute single-use reset link `/member/reset-password?token=...` $\rightarrow$ Enter new password.
   - Observe that `tokenVersion` increments, immediately invalidating any previous login sessions across all devices.

---

### Phase 5: Financial Precision, Rent Roll & Payment Reversals (3 Minutes)
1. Allocate Bed **201-A** to `Aarav Mehta` with Monthly Rent: `₹9,500`, Security Deposit: `₹15,000`.
2. Navigate to **Rent & Payments** (`/rent`).
3. Generate the monthly billing invoice for the current period.
4. Record a payment of `₹9,500` via `UPI` with Transaction Reference `UPI-ICICI-8839201`.
5. Open the receipt modal and demonstrate printable thermal receipt layout.
6. **Demonstrate Reversal Invariant**:
   - Click **"Reverse Payment"** $\rightarrow$ Provide reason: *"Tenant entered incorrect UPI reference; re-settling via NEFT"*.
   - Observe that the payment is **never deleted**; `is_reversed` is set to `true`, and the rent record balance immediately updates back to `₹9,500 DUE`.

---

### Phase 6: Resident Self-Service Experience & Ticket Flow (3 Minutes)
1. Log out from the Owner account.
2. Navigate to the dedicated Member Login portal: `http://localhost:5173/member/login`.
   *(Note: attempting to enter owner credentials here rejects the login with clear guidance to use the Owner Portal).*
3. Sign in as the resident: `aarav.mehta@example.com`.
4. **Observe 8-Module Resident Self-Service Portal**:
   - **Resident Dashboard**: Personalized occupancy card (Bed 201-A, Room 201, ₹9,500/mo), rent status badge, deposit summary, and quick action shortcuts.
   - **My Accommodation**: Room configuration, room-sharing inventory, and check-in timeline.
   - **My Rent & Bills**: Transparent monthly breakdown of base rent, utility fees, penalties, and payment status.
   - **My Payments**: Complete payment history with instant thermal receipt view.
   - **Member-Driven Maintenance Submission**: Click **"Raise New Ticket"** $\rightarrow$ Category: `Electrical`, Priority: `MEDIUM`, Description: *"Ceiling fan speed regulator noisy in Room 201"*. Submit ticket and observe immediate audit entry on ticket timeline.
   - **Announcements & Notifications**: View community broadcasts and personal notifications.
   - **Profile & Masked KYC**: Shoulder-surfing safe view showing masked Aadhaar (`XXXXXXXX9900`) and emergency contact info.
5. **Cross-Role Verification**: Log back into the Owner account (`/login`), navigate to `/complaints`, and observe the new maintenance ticket. Demonstrate that the Owner interface has no "Register Complaint" button (submission is strictly resident-driven) and allows the owner to investigate and transition status to `IN_PROGRESS` or `RESOLVED` with technician audit notes.

---

## 5. Post-Demo Clean Slate Reset

After completing the demonstration, verify and reset test databases back to the pristine portfolio baseline:
```bash
# Verify regression test integrity
npm run test:reconcile

# Verify databases remain 100% clean
npm run db:verify
npm run test:db:verify
```
Both checks will output green confirmation messages showing 128 available beds and 0 mock records.
