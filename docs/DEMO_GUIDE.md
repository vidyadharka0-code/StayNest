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
- 24 regression suites with 1,887 passing verifications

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

| Persona | Role | Email | Password | Primary Objective |
| :--- | :--- | :--- | :--- | :--- |
| **Priya Sharma** | `OWNER` | `owner@staynest.com` | `Owner@123` | Property administration, bed allocation, financial ledger, audit logs |
| **Rajesh Kumar** | `MANAGER` | `manager@staynest.com` | `Manager@123` | Day-to-day operations, maintenance complaints, notices |
| **Demo Resident** | `MEMBER` | *Created dynamically during demo* | *Set during onboarding* | Personal bills, payments, maintenance tickets, announcements |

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
1. Sign in as `owner@staynest.com` / `Owner@123`.
2. **Inspect Session Security**:
   - Open Chrome DevTools $\rightarrow$ Application $\rightarrow$ Local Storage. Note that it is **completely empty**!
   - Navigate to Application $\rightarrow$ Cookies. Note `staynest_token` is stored with `HttpOnly`, `SameSite=Lax`.
3. **Observe Owner Dashboard**:
   - Live KPI cards: Total Beds (128), Available Beds (128), Occupied (0), Maintenance (0).
   - Quick action bar: Allocate Bed, Record Payment, Post Notice, Log Expense.
   - Real-time occupancy breakdown by floor (Floors 1 through 4).

---

### Phase 3: Visual Bed Matrix & Overbooking Prevention (3 Minutes)
1. Navigate to **Rooms & Beds** (`/rooms`).
2. Filter by **Floor 2** and room type **AC**.
3. Select Room **201** (Triple Sharing, Beds 201-A, 201-B, 201-C).
4. **Key Technical Highlight – Stored Virtual Generated Columns**:
   - Explain how MySQL stored generated columns (`active_bed_id = IF(status = 'ACTIVE', bed_id, NULL)`) prevent double-booking at the database engine level via unique index `uq_active_bed`.
   - Even if two managers submit allocations concurrently on the exact same millisecond, MySQL guarantees exactly one succeeds and the other receives `ER_DUP_ENTRY` / Prisma `P2002`.

---

### Phase 4: Resident Onboarding & KYC Redaction (2 Minutes)
1. Navigate to **Members** (`/members`) $\rightarrow$ Click **"Register New Resident"**.
2. Enter resident details:
   - Full Name: `Aarav Mehta`
   - Email: `aarav.mehta@example.com`
   - Phone: `9876543210`
   - KYC Document: `Aadhaar Card`
   - Aadhaar Number: `5566-7788-9900`
3. Click **Save Resident**.
4. **Observe KYC Redaction**:
   - The member record displays `Aadhaar: XXXXXXXX9900`.
   - Shoulder-surfing protection is strictly enforced.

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

### Phase 6: Resident Dashboard Experience (2 Minutes)
1. Log out from the Owner account.
2. Log in as the resident: `aarav.mehta@example.com`.
3. **Observe Resident Portal**:
   - Resident is locked to their personal tenancy (Bed 201-A, Floor 2).
   - Personal payment history and outstanding balance.
   - File a maintenance complaint: *"Ceiling fan speed regulator noisy in Room 201"* with Priority: `MEDIUM`.
   - View property broadcast notice: *"Water tank maintenance scheduled for Sunday"*.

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
