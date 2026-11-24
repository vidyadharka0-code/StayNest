# StayNest – Technical Architecture Specification

**System Classification:** Single-Property PG Operations Management Platform  
**Target Deployment:** Bengaluru, Karnataka, India  
**Target Property:** Single PG Facility (4 Floors, 36 Rooms, 128 Beds)  
**Primary Framework:** Next.js (App Router, Server Actions, React Server Components)  
**Database:** MySQL 8.0+ (InnoDB)  
**ORM:** Prisma ORM  
**Styling & UI:** Tailwind CSS, Radix UI primitives, Reusable Isometric SVG Components  

---

## 1. System Architecture Overview

StayNest follows a clean, layered monolithic architecture designed for extreme reliability, rapid local execution, and low operational overhead for a single PG owner.

```
+-----------------------------------------------------------------------------------+
|                                PRESENTATION TIER                                  |
|  - Next.js App Router (React Server Components + Client Islands)                  |
|  - Owner Room Management Dashboard (4 Floor Tabs · 9 Room Cards · 128 Beds)      |
|  - Reusable 3D Isometric SVG Bed Artwork (Status-driven: Green / Red)             |
|  - Responsive Layout (Desktop Workstations, Tablets, Mobile Devices)             |
+-----------------------------------------------------------------------------------+
                                        |
                                        v
+-----------------------------------------------------------------------------------+
|                               APPLICATION SERVICES                                |
|  - Server Actions (`assignBedAction`, `recordPaymentAction`, `createComplaint`)   |
|  - Dynamic Metrics Calculation Engine (Rent, Occupancy, Dues, Complaints)         |
|  - Input Validation & Normalization Layer (Zod Schemas)                           |
|  - Authentication & Role-Based Access Control (NextAuth.js / Jose)                |
+-----------------------------------------------------------------------------------+
                                        |
                                        v
+-----------------------------------------------------------------------------------+
|                             DATA ACCESS & PERSISTENCE                             |
|  - Prisma ORM 5.x / 6.x Client (Type-safe query generation)                       |
|  - Interactive Serialized Transactions (`prisma.$transaction`)                    |
|  - Pessimistic Row Locking (`SELECT ... FOR UPDATE`)                              |
|  - MySQL Generated Virtual Columns with Unique Constraints                        |
+-----------------------------------------------------------------------------------+
                                        |
                                        v
+-----------------------------------------------------------------------------------+
|                                  DATABASE TIER                                    |
|  - MySQL 8.0+ Community / Cloud Engine (InnoDB, `utf8mb4_unicode_ci`)             |
|  - Strict Foreign Key Enforcement & Cascades (`RESTRICT` on financial records)   |
|  - Permanent Historical Audit Trails (Soft termination of bed assignments)        |
+-----------------------------------------------------------------------------------+
```

---

## 2. Technology Stack Selection & Rationale

| Layer | Chosen Technology | Architectural Rationale |
| :--- | :--- | :--- |
| **Backend / Frontend Framework** | Next.js 14+ (App Router) | Unified TypeScript codebase; React Server Components reduce client JS bundle size; Server Actions execute database mutations securely without exposing internal APIs. |
| **Database Engine** | MySQL 8.0+ (InnoDB) | Rock-solid relational integrity; ACID transaction support; row-level pessimistic locking (`FOR UPDATE`); virtual column indexing for partial uniqueness. |
| **Object-Relational Mapping** | Prisma ORM | End-to-end TypeScript type-safety; declarative schema migrations; clean relationship querying; interactive transaction API. |
| **Styling & Design System** | Tailwind CSS + Radix UI | Utility-first CSS provides high render performance and zero runtime overhead; Radix provides accessible modal/drawer primitives. |
| **Bed Illustration Layer** | Pure Reusable Isometric SVG | **Zero Three.js / WebGL / GLB overhead.** Instant client rendering, 100% scalable vector fidelity, themeable via CSS variables, mobile-friendly. |
| **Validation Layer** | Zod | Runtime type validation matching Prisma models across client forms and server actions. |

---

## 3. Owner Dashboard Metrics Engine

The dashboard calculates nine critical operational metrics dynamically. Below is the mathematical definition, MySQL query, and Prisma implementation for every metric:

### 3.1 Metric 1: Total Rooms
* **Definition:** Count of all physical rooms in the PG facility.
* **Expected Value:** Constant `36`.
* **Prisma:**
  ```typescript
  const totalRooms = await prisma.room.count();
  ```

### 3.2 Metric 2: Total Beds
* **Definition:** Count of all physical beds in the PG facility.
* **Expected Value:** Constant `128`.
* **Prisma:**
  ```typescript
  const totalBeds = await prisma.bed.count();
  ```

### 3.3 Metric 3: Occupied Beds
* **Definition:** Number of beds currently occupied by active tenants.
* **Prisma:**
  ```typescript
  const occupiedBeds = await prisma.bed.count({
    where: { status: "OCCUPIED" },
  });
  ```

### 3.4 Metric 4: Available Beds
* **Definition:** Number of beds currently available for assignment.
* **Prisma:**
  ```typescript
  const availableBeds = await prisma.bed.count({
    where: { status: "AVAILABLE" },
  });
  ```

### 3.5 Metric 5: Occupancy Percentage
* **Definition:** Ratio of occupied beds to total beds expressed as a percentage.
* **Formula:** `(occupiedBeds / totalBeds) * 100`
* **Implementation:**
  ```typescript
  const occupancyPercentage = totalBeds > 0 
    ? Math.round((occupiedBeds / totalBeds) * 1000) / 10 
    : 0; // e.g., 87.5%
  ```

### 3.6 Metric 6: Expected Monthly Rent
* **Definition:** Total monthly rent expected from all currently active bed assignments for the current billing cycle.
* **Prisma:**
  ```typescript
  const activeAssignments = await prisma.bedAssignment.findMany({
    where: { status: "ACTIVE" },
    select: { agreedMonthlyRent: true },
  });
  const expectedMonthlyRent = activeAssignments.reduce(
    (sum, a) => sum + Number(a.agreedMonthlyRent),
    0
  );
  ```

### 3.7 Metric 7: Rent Collected
* **Definition:** Total sum of all payments received for the current month's billing period.
* **Prisma:**
  ```typescript
  const currentBillingPeriod = new Date().toISOString().slice(0, 7); // e.g., "2026-11"
  
  const paymentAggregation = await prisma.payment.aggregate({
    _sum: { amount: true },
    where: {
      rentRecord: {
        billingPeriod: currentBillingPeriod,
      },
    },
  });
  const rentCollected = Number(paymentAggregation._sum.amount ?? 0);
  ```

### 3.8 Metric 8: Pending Rent
* **Definition:** Total outstanding rent balance remaining to be collected for the current billing cycle.
* **Formula:** `Math.max(0, expectedMonthlyRent - rentCollected)`
* **Implementation:**
  ```typescript
  const pendingRent = Math.max(0, expectedMonthlyRent - rentCollected);
  ```

### 3.9 Metric 9: Open Complaints
* **Definition:** Count of maintenance or facility complaints currently unresolved.
* **Prisma:**
  ```typescript
  const openComplaints = await prisma.complaint.count({
    where: {
      status: { in: ["OPEN", "IN_PROGRESS"] },
    },
  });
  ```

---

## 4. Bed Allocation & Concurrency Architecture

### 4.1 Race Condition Threat Model
In a busy PG during month-end or admission rushes, two staff members or the owner on two separate devices could attempt to assign the same available bed (e.g., Bed `203-A`) to two different members at the exact same moment.

### 4.2 Two-Tier Defense Strategy

#### Tier 1: Application-Level Serialized Transaction with Pessimistic Lock
Using Prisma interactive transaction (`prisma.$transaction`), we issue a `SELECT ... FOR UPDATE` raw statement on the target bed. This acquires an exclusive row lock at the MySQL InnoDB engine level. Any competing request is forced to block until the first transaction commits or rolls back.

```
Request 1 (Owner Desktop)                Request 2 (Owner Mobile)
       |                                           |
       v                                           v
[BEGIN TRANSACTION]                         [BEGIN TRANSACTION]
SELECT * FROM beds                          SELECT * FROM beds
WHERE id = 25 FOR UPDATE;                   WHERE id = 25 FOR UPDATE;
       |                                           |
(Lock Acquired)                            (BLOCKED BY INNODB ENGINE)
Status is AVAILABLE -> OK                          |
UPDATE beds SET status='OCCUPIED';                 |
INSERT INTO bed_assignments (...);                 |
[COMMIT TRANSACTION]                               |
       |                                           v
  (Lock Released) ------------------------> (Lock Acquired)
                                            Status is NOW 'OCCUPIED'
                                            [ABORT & ROLLBACK]
                                            Return: "Bed already allocated"
```

#### Tier 2: Database Storage Engine Uniqueness Enforcement
Even if an application-level bug bypassed the check, the MySQL InnoDB unique constraint on the virtual column `active_bed_id` (`UNIQUE KEY uq_active_bed (active_bed_id)`) guarantees that MySQL will reject a second active row insertion with an immediate `Error 1062: Duplicate entry`.

---

## 5. Security, Validation & Data Integrity

### 5.1 Defense in Depth
1. **Parameterized Queries:** All database interactions are executed via Prisma ORM parameterized statements, eliminating SQL injection vulnerabilities.
2. **Strict Foreign Key Constraints (`ON DELETE RESTRICT`):** Member records with past payments, bed assignments, or complaints cannot be deleted from the database.
3. **Audit Immutability:** Tenant checkouts update the `status` to `TERMINATED` and record an `end_date`; no rows are dropped.
4. **Zod Input Sanitization:** Form payloads are validated on both client and server before reaching the service layer.
5. **Secure Authentication:** Passwords hashed using `bcrypt` (work factor 10). Session tokens stored in HTTP-only, secure, SameSite cookies.

---

## 6. Future Implementation Considerations (Post-V1 Expansion)

While StayNest V1 strictly focuses on single-PG operational excellence, the database schema and architecture are deliberately designed to support future operational enhancements without breaking changes:

1. **Member Self-Service Portal:** Using the existing `members` table and phone verification (OTP), a future tenant portal can allow residents to view their personal rent receipts and log maintenance tickets directly.
2. **Automated WhatsApp Rent Reminders:** An automated background worker (cron) can query `rent_records` where `status = 'PENDING'` around the 3rd of each month and trigger WhatsApp billing notifications via WhatsApp Business API.
3. **Biometric / Smart Lock Integration:** The `bed_assignments` ledger contains exact `start_date` and `end_date` values which can sync with an on-premises biometric turnstile or RFID gate.
4. **Utility & Expense Tracking:** An `expenses` table can easily be added to track electricity bills, water tankers, Wi-Fi subscriptions, and cook/housekeeping salaries to provide net PG profit calculations.
