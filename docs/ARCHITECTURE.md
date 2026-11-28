# StayNest – Technical Architecture & System Design

**Document Version:** 2.0.0  
**Status:** Approved & Implemented (Phase 8C)  
**System Classification:** Single-Property PG Operations Management Platform  
**Target Deployment:** Bengaluru, Karnataka, India  
**Target Property:** Single PG Facility (4 Floors · 36 Rooms · 128 Beds)  

---

## 1. High-Level Architectural Overview

StayNest is architected as a clean, decoupled, high-performance client-server application engineered specifically for a single paying guest (PG) property in Bengaluru. It separates presentation concerns (Vite + React 18) from core business logic (Node.js + Express + Prisma + MySQL 8.0) while guaranteeing strict ACID transactional integrity, role-based authorization, and sub-100ms API response times.

```mermaid
flowchart TD
    subgraph Client["Client Tier (React 18 + Vite)"]
        UI_PUBLIC["Public Landing & Dedicated Logins\n(/, /login, /member/login)"]
        UI_OWNER["Owner Operations Portal\n(/, /floors, /members, /rent, /payments, /complaints)"]
        UI_RESIDENT["Resident Self-Service Portal\n(/member/dashboard, /member/accommodation, /member/rent, /member/payments, /member/complaints)"]
        UI_STORE["Auth & Notification Context\n(Tokenless HTTP-Only Cookies)"]
    end

    subgraph Gateway["Security & Middleware Gateway"]
        MW_HELMET["Helmet Security Headers"]
        MW_CORS["CORS Allowlist Validator"]
        MW_CSRF["Origin / Referer CSRF Guard"]
        MW_LIMIT["Rate Limiter (Brute-Force Protection)"]
        MW_AUTH["JWT Authentication & Token Revocation"]
        MW_RBAC["Role-Based Access Control (OWNER vs MEMBER)"]
        MW_VALID["Zod Schema Validation Pipeline"]
    end

    subgraph Backend["Express Application Services"]
        SVC_AUTH["Auth Service"]
        SVC_INV["Floor & Bed Inventory Service"]
        SVC_MEM["Member Management Service"]
        SVC_ASSIGN["Bed Allocation Service"]
        SVC_RENT["Rent Generation & Ledger Service"]
        SVC_PAY["Payment & Reversal Service"]
        SVC_COMP["Complaint & Timeline Service"]
        SVC_ANN["Announcement & Notification Service"]
        SVC_PORTAL["Resident Self-Service Portal Service"]
    end

    subgraph Database["Database Persistence (MySQL 8.0 via Prisma)"]
        DB_USERS[("Users & Credentials")]
        DB_INV[("Floors, Rooms & Beds")]
        DB_MEM[("Members & KYC")]
        DB_ASSIGN[("Bed Assignments (Unique Active)")]
        DB_RENT[("Rent Records & Ledger")]
        DB_PAY[("Payments & Reversals")]
        DB_COMP[("Complaints & Audit Updates")]
        DB_NOTIF[("Announcements & Notifications")]
    end

    Client -->|RESTful JSON + HTTP-Only Cookie| Gateway
    Gateway --> Backend
    Backend -->|Prisma 5 Client / Transactions| Database
```

---

## 2. Tier Specifications

### 2.1 Presentation Tier (Frontend)
- **Framework:** React 18 with Vite 6 build system.
- **Routing:** React Router v6 with declarative `AppRoutes`, route guards (`ProtectedRoute`, `PublicRoute`), and dynamic `React.lazy()` chunking.
- **Dual-Entry Authentication Architecture:** Separate, purpose-built login gateways for Owners (`/login`) and Residents (`/member/login`). Protected routes enforce role isolation: unauthenticated `/member/*` traffic redirects to `/member/login`, unauthenticated property traffic redirects to `/login`, and cross-role attempts receive explicit guidance or automatic redirection.
- **Operational Owner Dashboard:** A comprehensive property command center that eliminates obsolete development-stage readiness badges, replacing them with 8 live KPI cards (Floors, Rooms, Total Beds, Occupied, Available, Occupancy %, Collections, Outstanding Rent), visual occupancy progress, room-sharing distribution, billing reconciliation, recent payments ledger, and maintenance triage.
- **Member Self-Service Portal:** An 8-subview responsive portal (`/member/dashboard`, `/member/accommodation`, `/member/rent`, `/member/payments`, `/member/complaints`, `/member/announcements`, `/member/notifications`, `/member/profile`) scoped strictly to `req.user.id` to prevent IDOR vulnerabilities.
- **Role-Separated Complaint Lifecycle:** Maintenance complaints are exclusively submitted by residents via the self-service portal (`/member/complaints`). The Owner Complaints interface (`/complaints`) acts solely as an investigation and resolution desk without complaint registration buttons.
- **Styling & Design Tokens:** Tailwind CSS 3.4 with custom typography, high-contrast focus rings (`focus-visible:ring-2 focus-visible:ring-sky-500`), and `@media (prefers-reduced-motion: reduce)` safety.
- **3D Isometric Bed Matrix:** Reusable SVG vector component (`IsometricBed.tsx`) providing isometric geometry, soft ambient ground shadows, and status-driven colors (Emerald Available / Rose Occupied).
- **Opening Page Identity:** Three.js-powered ASCII particle stream canvas with Vapor Type animated lettering appearing right-to-left.
- **Performance Optimization:** Code-splitting with Vite manual chunks (`vendor-react`, `vendor-three`, `vendor-icons`), dropping entry bundle size from 1,249 kB to **95.57 kB** (gzip: 32.49 kB).

### 2.2 Backend & Security Tier (API)
- **Runtime:** Node.js 20+ with Express 4 and TypeScript.
- **Authentication:** Stateless JSON Web Tokens (JWT) signed with HS256, transmitted exclusively through secure `HttpOnly`, `SameSite=Lax` cookies (`staynest_token`). Zero tokens in web storage (`localStorage` / `sessionStorage`).
- **Session Revocation:** Integer `tokenVersion` stored on `User` model, incremented on password changes and logout to invalidate historical JWTs instantly.
- **Input Validation:** Strict Zod validation schemas intercepting malformed IDs, non-positive financial amounts, invalid dates, and unauthorized payload properties.
- **Error Handling:** Centralized operational error middleware returning structured JSON error responses with standard error codes (`ROOM_NOT_FOUND`, `DUPLICATE_PHONE`, `PAYMENT_EXCEEDS_BALANCE`).

### 2.3 Persistence Tier (Database)
- **Database Engine:** MySQL 8.0+ running the InnoDB storage engine for full ACID compliance and row-level locking.
- **ORM:** Prisma ORM 5.x with type-safe schema definitions and automated migration tracking.
- **Active Assignment Uniqueness:** Enforced via MySQL virtual generated columns and unique indexes to prevent a bed from being occupied twice simultaneously or a member from holding duplicate active stays.
- **Financial Precision:** Persisted monetary columns use Prisma `Decimal(10, 2)` mapped to MySQL `DECIMAL(10, 2)` to eliminate floating-point arithmetic errors.

---

## 3. Core Business Lifecycles

### 3.1 Bed Allocation & Occupancy Lifecycle

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE : Bed Initialized
    AVAILABLE --> OCCUPIED : Owner Allocates Member (Active Assignment Created)
    OCCUPIED --> OCCUPIED : Room / Bed Transfer (Atomic Transaction)
    OCCUPIED --> TERMINATED : Member Move-Out (End Date Recorded)
    TERMINATED --> AVAILABLE : Bed Freed for New Tenancy
    AVAILABLE --> [*]
```

- **Concurrency Safety:** Bed allocation executes inside an interactive serialized transaction (`prisma.$transaction`). The bed status is locked, member active tenancy checked, and assignment created atomically.
- **Historical Retention:** Ending a tenancy updates `status: TERMINATED` and sets `endDate`. The record is never deleted from `bed_assignments`.

---

### 3.2 Monthly Rent Billing Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING : Monthly Rent Batch Generated
    PENDING --> PARTIALLY_PAID : Partial Payment Received (Balance > 0)
    PARTIALLY_PAID --> PAID : Full Balance Settled (Balance = 0)
    PENDING --> PAID : Single Full Payment
    PENDING --> OVERDUE : Due Date Elapsed (Unpaid)
    PARTIALLY_PAID --> OVERDUE : Due Date Elapsed (Partial)
    OVERDUE --> PAID : Arrears Settled
    PAID --> [*]
```

- **Determinism:** Rent generation snapshots the member's current `agreedMonthlyRent` for the target billing period (`YYYY-MM`). Room transfers do not alter historical bills.
- **Uniqueness:** A unique constraint on `(member_id, billing_period)` guarantees a member is never billed twice for the same month.

---

### 3.3 Payment Collection & Reversal Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Owner as PG Owner
    participant API as StayNest API
    participant DB as MySQL Database
    actor Resident as PG Resident

    Owner->>API: POST /api/payments (rentRecordId, amount, method, ref)
    API->>DB: Begin Transaction (Lock Rent Record)
    DB-->>API: Total Due & Amount Paid
    alt Amount > Outstanding Balance
        API-->>Owner: 409 Conflict (PAYMENT_EXCEEDS_BALANCE)
    else Valid Amount
        API->>DB: Insert Payment Row (status: SUCCESS)
        API->>DB: Update Rent Record (amountPaid += amount, status updated)
        DB-->>API: Commit Transaction
        API-->>Owner: 201 Created (Payment Receipt Available)
        API-->>Resident: Real-Time Balance Updated
    end

    opt Payment Reversal (Audit Correction)
        Owner->>API: POST /api/payments/:id/reverse (reason)
        API->>DB: Lock Payment & Rent Record
        API->>DB: Mark Payment isReversed=true, reversalReason, reversedAt
        API->>DB: Deduct from Rent Record amountPaid
        API-->>Owner: 200 OK (Payment Reversed, Receipt Revoked)
    end
```

---

### 3.4 Maintenance Complaint Lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN : Resident Submits Ticket (Category, Title, Desc)
    OPEN --> IN_PROGRESS : Owner Acknowledges & Dispatches Vendor
    IN_PROGRESS --> RESOLVED : Work Completed & Confirmed
    OPEN --> DISMISSED : Duplicate or Invalid Request
    RESOLVED --> [*]
```

---

### 3.5 Announcement Broadcast & Notification Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Owner as PG Owner
    participant API as Announcement Service
    participant DB as MySQL Database
    actor Residents as Active Residents

    Owner->>API: POST /api/announcements (title, content, priority, expiresAt)
    API->>DB: Query Active Members with Active Bed Assignments
    DB-->>API: List of Active Resident User IDs
    API->>DB: Insert Announcement (status: PUBLISHED)
    API->>DB: Batch Insert Notifications for Active Residents
    DB-->>API: Commit
    API-->>Residents: Notice Appears in Feed & Notification Center
```

---

## 4. Single-Property Bengaluru Facility Specification

| Parameter | Configuration | Details |
|---|---|---|
| **Property Name** | StayNest PG | Main Bengaluru Branch |
| **Location** | Bengaluru, Karnataka, India | Electronic City / Koramangala operations profile |
| **Floors** | 4 Floors | Floor 1 (`101`–`109`), Floor 2 (`201`–`209`), Floor 3 (`301`–`309`), Floor 4 (`401`–`409`) |
| **Rooms Per Floor** | 9 Rooms | Total: 36 Rooms |
| **Room Configurations** | Rooms 1–5: 4-Sharing<br>Rooms 6–9: 3-Sharing | 20 Four-sharing rooms (80 beds)<br>16 Three-sharing rooms (48 beds) |
| **Total Bed Capacity** | **128 Beds** | Fully enumerated from `101-A` through `409-C` |
| **Tariff Schedule** | Four-Sharing: **₹7,500 / month**<br>Three-Sharing: **₹8,000 / month** | Set by Room Type configuration |
| **Max Monthly Revenue** | **₹9,84,000 / month** | (80 × ₹7,500) + (48 × ₹8,000) at 100% occupancy |
