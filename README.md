# StayNest – Single-Property PG Management System

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.x-646CFF.svg?logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.x-38B2AC.svg?logo=tailwind-css)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933.svg?logo=nodedotjs)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.x-000000.svg?logo=express)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-5.x-2D3748.svg?logo=prisma)](https://www.prisma.io/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1.svg?logo=mysql)](https://www.mysql.com/)
[![Playwright](https://img.shields.io/badge/Playwright-1.40+-2EAD33.svg?logo=playwright)](https://playwright.dev/)
[![WCAG](https://img.shields.io/badge/Accessibility-WCAG%202.2%20AA-success.svg)](https://www.w3.org/WAI/standards-guidelines/wcag/)

> **Institutional-Grade, Single-Property PG (Paying Guest) Hostel Management Platform** engineered with a focus on financial ledger immutability, zero-overbooking concurrency safety, complete client-side token isolation, and responsive resident experience. Tailored for urban hostel operations in Bengaluru, Karnataka, India.

---

## 1. Executive Portfolio Highlights

- **Interactive Hero Canvas**: Atmospheric WebGL particle canvas featuring React Bits Pro Vapor Type condensing typography and ASCII Stream particle funnel on `/`.
- **Ultra-Lean Bundle Architecture**: 100% code-split Three.js bundle (`vendor-three`, 517 kB) isolated to the opening route; core initial entry payload is **95.57 kB** (32.49 kB gzip) — a **92.5% reduction** from monolith baselines.
- **Zero-Overbooking Concurrency Invariant**: Powered by MySQL 8.0 Stored Virtual Generated Columns (`active_bed_id`, `active_member_id`) and unique indexes, preventing duplicate allocations at the database engine level.
- **Immutable Financial Ledger**: Double-entry financial tracking with atomic payment reversals (`is_reversed`), zero hard-deletes on payments, and automatic balance recalculations.
- **Zero Client-Side Token Exposure**: Complete elimination of `localStorage` / `sessionStorage` tokens; session management is governed strictly by a single HTTP-only, SameSite, Secure cookie with database-backed `tokenVersion` invalidation.
- **Operational Owner Dashboard**: Complete removal of development readiness metrics, replaced with an institutional property-management operations center featuring 8 live KPI cards, visual occupancy progress bar, room type breakdown, monthly financial reconciliation, recent payments ledger, and maintenance triage.
- **Dedicated Resident Portal & Dual Authentication**: Distinct Owner Login (`/login`) and Member Login (`/member/login`) with role rejection guards, paired with an 8-module self-service Resident Portal (Dashboard, Accommodation, Rent Ledger, Payments & Thermal Receipts, Complaints Submission & Timeline, Announcements, Notifications, and Profile with masked KYC).
- **Member Onboarding & Cryptographic Lifecycle**: Automated resident account provisioning upon registration, single-use activation tokens stored exclusively as SHA-256 hashes (24h expiry), live password strength indicators on `/member/activate`, anti-enumeration password recovery on `/member/forgot-password`, server-side `tokenVersion` session invalidation, and Owner administrative controls (resend, revoke, suspend, reactivate).
- **Member-Driven Maintenance Workflow**: Maintenance tickets are exclusively registered by residents via the self-service portal, while the Owner interface serves as an investigation and resolution desk.
- **Automated Regression Harness**: **2,004 automated checks across 25 test suites** (1,947 integration assertions + 57 Playwright end-to-end browser scenarios) with zero metric drift.

---

## 2. Technology Stack

| Layer | Technology | Key Capabilities & Architecture |
| :--- | :--- | :--- |
| **Frontend Framework** | React 18 + Vite | Functional components, custom hooks, React Router v6, Suspense lazy-loading |
| **Styling & Design** | Tailwind CSS | Mobile-first responsive layouts, calibrated WCAG 2.2 AA contrast ($\ge 4.5:1$) |
| **Interactive Graphics** | Three.js | Vapor Type typography, ASCII stream WebGL particle funnel |
| **Backend Runtime** | Node.js + Express + TypeScript | Modular controller-service architecture, custom middleware pipeline |
| **ORM & Database** | Prisma + MySQL 8.0 | Stored virtual columns, connection pooling, ACID transaction guarantees |
| **Session Security** | JWT in HTTP-only Cookie | Single HTTP-only cookie (`staynest_token`), server-side `tokenVersion` invalidation |
| **Input Validation** | Zod | Runtime schema validation and sanitization on all mutation endpoints |
| **Testing Harness** | Custom Runner + Playwright | 25 suites, 2,004 checks, isolated `staynest_test` database environment |

---

## 3. High-Level Architecture

```mermaid
flowchart TD
    Client["Client Browser (React 18 + Vite SPA)"]
    Opening["Three.js 3D Interactive Opening (/ )"]
    OwnerApp["Owner & Manager Portal (/dashboard)"]
    ResidentApp["Resident Portal (/member-portal)"]

    Client --> Opening
    Client --> OwnerApp
    Client --> ResidentApp

    Opening -.->|Lazy Loaded 517 kB| ThreeChunk["vendor-three Chunk"]
    OwnerApp & ResidentApp --> API["Express TypeScript REST API (/api)"]

    subgraph Backend_Middleware["Security & Middleware Pipeline"]
        Cors["Strict Origin CORS"]
        Helmet["Security Headers (CSP, HSTS)"]
        RateLimit["Rate Limiting"]
        CookieAuth["HTTP-only Cookie Auth & RBAC"]
        ZodVal["Zod Schema Validation"]
    end

    API --> Cors --> Helmet --> RateLimit --> CookieAuth --> ZodVal

    subgraph Service_Tier["Business Services"]
        AuthSvc["Auth & Token Service"]
        BedSvc["Bed & Room Allocation"]
        RentSvc["Rent & Payment Ledger"]
        CompSvc["Complaint SLA Engine"]
        CommSvc["Announcement Broadcast"]
    end

    ZodVal --> Service_Tier

    subgraph Data_Tier["Persistence Tier (MySQL 8.0)"]
        Prisma["Prisma ORM Client"]
        MySQL[("MySQL 8.0 Database
        • Stored Generated Columns
        • Immutable Payment Ledger
        • 128 Beds Inventory")]
    end

    Service_Tier --> Prisma --> MySQL
```

---

## 4. Key Platform Features

### Property Administration (`OWNER` & `MANAGER`)
- **Operational Owner Dashboard**: Centralized command center presenting 8 live property KPI metrics (Floors, Rooms, Total Beds, Occupied, Available, Occupancy Rate %, Monthly Collections, Outstanding Rent), visual occupancy progress, room-sharing distribution, and financial summaries.
- **Real-Time Property Matrix**: Visual inventory tracking across 4 floors, 36 rooms, and 128 beds with real-time status badges (`AVAILABLE`, `OCCUPIED`, `MAINTENANCE`).
- **Resident KYC Lifecycle**: Comprehensive onboarding with identity document collection, guardian contacts, and strict automated identity masking (`XXXX-XXXX-1234`).
- **Rent Roll & Payment Ledger**: Automated monthly rent generation, partial payment tracking, late fee calculation, printable thermal receipts, and audited payment reversals.
- **Property Expenses**: Operational expense categorization (Electricity, Water, WiFi, Cook, Maintenance) with month-over-month P&L aggregation.
- **Complaint Resolution Desk**: Investigation, SLA tracking, and status resolution for tickets submitted by residents, featuring category breakdowns and chronological timeline progression.
- **Floor-Targeted Announcements**: Broadcast notices distributed to all residents or specific floors.

### Resident Self-Service Portal (`MEMBER`)
- **Dedicated Resident Authentication**: Dedicated login portal at `/member/login` with resident styling, credential validation, and administrative role rejection.
- **Resident Dashboard**: Personalized occupancy overview displaying room number, bed number, monthly rent rate, security deposit held, and quick actions.
- **My Accommodation**: Room and bed details, sharing configuration, check-in date, and room inventory.
- **My Rent & Bills**: Direct access to monthly rent invoices, billing periods, due dates, breakdown of base rent and adjustments.
- **Payments & Receipts**: Verified payment history with instant printable thermal receipt view.
- **Maintenance Ticketing**: Exclusive resident-driven complaint submission with category selection, urgency level, description, and status timeline inspection.
- **Notice Board**: Centralized view of property rules, maintenance announcements, and facility schedules.
- **Profile & Masked KYC**: View personal profile, emergency contacts, and masked identification documents adhering to privacy standards.

---

## 5. Technical Documentation Index

For deep-dive engineering specifications, consult the comprehensive documentation library:

- 📐 [**System Architecture & Flow Diagrams**](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/ARCHITECTURE.md): Full component topology, request lifecycles, and sequence diagrams.
- 🗄️ [**Database Design & Schema Specification**](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/DATABASE_DESIGN.md): MySQL DDL, virtual generated columns, indexing strategy, and ERDs.
- 🔒 [**Application Security & Threat Model**](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/SECURITY.md): JWT cookie flows, RBAC matrix, KYC redaction, and attack surface mitigations.
- 🧪 [**Testing & Quality Assurance Guide**](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/TESTING.md): Breakdown of the 25 suites, 2,004 checks, and test runner architecture.
- ⚠️ [**Known Technical Limitations**](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/KNOWN_LIMITATIONS.md): Transparent disclosures regarding single-property scope and simulated payment gateways.
- 🎬 [**10-15 Min Recruiter Demonstration Script**](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/DEMO_GUIDE.md): Step-by-step walkthrough for live technical evaluations.

---

## 6. Quick Start & Setup

### Prerequisites
- Node.js ($\ge 18.0.0$)
- MySQL Server 8.0+
- npm ($\ge 9.0.0$)

### Installation
```bash
# Clone the repository
git clone https://github.com/vidyadharka0-code/StayNest.git
cd StayNest

# Install backend & root dependencies
npm install

# Install frontend dependencies
cd frontend && npm install && cd ..
```

### Environment Configuration
Create `.env` in the root directory:
```ini
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DATABASE_URL="mysql://root:password@localhost:3306/staynest"
TEST_DATABASE_URL="mysql://root:password@localhost:3306/staynest_test"

JWT_SECRET="staynest-super-secure-access-jwt-secret-key-32chars"
JWT_REFRESH_SECRET="staynest-super-secure-refresh-jwt-secret-key-32chars"
```

### Database Initialization
```bash
# Apply Prisma migrations
npx prisma migrate deploy

# Seed pristine baseline (1 property, 4 floors, 36 rooms, 128 beds)
npm run db:seed:pristine

# Verify database purity
npm run db:verify
```

### Run the Application
```bash
# Concurrently start Express backend (port 5000) & Vite frontend (port 5173)
npm run dev
```

---

## 7. Testing & Verification

```bash
# Run the complete 25-suite regression reconciliation harness (2,004 checks)
npm run test:reconcile

# Verify production and test databases remain 100% clean
npm run db:verify
npm run test:db:verify
```

---

## 8. Author & Developer Bio

**StayNest** is engineered by **Vidyadhar**, a Senior Full-Stack Engineer specializing in scalable React architectures, high-performance Node.js backend systems, relational database engineering, and application security.

- **GitHub**: [@vidyadharka0-code](https://github.com/vidyadharka0-code)
- **Specialization**: Full-Stack TypeScript, React 18, Express, MySQL 8, Prisma, Distributed Systems, Testing Automation.
