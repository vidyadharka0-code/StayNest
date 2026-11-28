# StayNest – Database Architecture & Schema Design

## 1. Overview & Data Model Philosophy

StayNest is an institutional-grade, single-property Paying Guest (PG) Hostel Management System engineered with MySQL 8.0 and Prisma ORM. The relational data architecture enforces strict referential integrity, absolute accounting immutability, transactional atomicity, and high auditability for hostel administration in Bengaluru, Karnataka, India.

```mermaid
erDiagram
    PROPERTY ||--|{ ROOM : contains
    PROPERTY ||--|{ EXPENSE : records
    PROPERTY ||--|{ USER : employs
    ROOM ||--|{ BED : contains
    BED ||--o{ BED_ASSIGNMENT : allocates
    MEMBER ||--|{ BED_ASSIGNMENT : occupies
    MEMBER ||--o{ RENT_RECORD : invoiced
    MEMBER ||--o{ PAYMENT : pays
    MEMBER ||--o{ COMPLAINT : files
    RENT_RECORD ||--o{ PAYMENT : collects
    USER ||--o{ COMPLAINT_ACTIVITY : actions
    USER ||--o{ AUDIT_LOG : tracks
```

---

## 2. Entity Relational Architecture

### 2.1 Core Relational Entities

1. **`Property`**: The single physical root facility (`StayNest PG`), managing operational metadata, capacity ceilings, and configuration.
2. **`Room`**: Physical room entities tied to floor numbers, configured sharing capacities (1-seater through 4-seater), room types (AC / Non-AC), and base rental amounts.
3. **`Bed`**: Individual bookable sleeping spaces (`AVAILABLE`, `OCCUPIED`, `MAINTENANCE`).
4. **`Member`**: Resident entity capturing identity, KYC documents, guardian details, and resident tenancy status (`ACTIVE`, `INACTIVE`, `NOTICE_PERIOD`).
5. **`BedAssignment`**: Tenancy contracts linking a `Member` to a `Bed` over a defined temporal range (`startDate`, `endDate`, `checkOutDate`), recording advance security deposit and monthly rent lock.
6. **`RentRecord`**: Monthly billing ledger items generated per resident period (`billingPeriod` in `YYYY-MM`), computing monthly rent, utility arrears, maintenance fees, total due, balance remaining, and billing status (`PENDING`, `PARTIALLY_PAID`, `PAID`, `OVERDUE`).
7. **`Payment`**: Financial transaction ledger capturing rent settlements, payment channels (`CASH`, `UPI`, `BANK_TRANSFER`), and immutable reversal tracking (`isReversed`, `reversalReason`, `reversedAt`).
8. **`Expense`**: Property-level operational expenditures categorized by utility, municipal, maintenance, and administrative cost centers.
9. **`Complaint` & `ComplaintActivity`**: Resident service ticket ledger supporting timeline comments, status transitions (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`), and resolution audit logging.
10. **`Announcement`**: Broadcast communications targeting all residents or floor-isolated cohorts.
11. **`User` & `RefreshToken`**: Administrative staff and resident identity credentials, bcrypt password hashes, RBAC roles (`OWNER`, `MANAGER`, `MEMBER`), and token version control.
12. **`AuditLog`**: System-wide administrative action tracking capturing actors, mutated entities, IP addresses, and JSON payload deltas.

---

## 3. MySQL 8.0 Schema Specification (DDL)

The production schema is managed via declarative Prisma migrations under [`prisma/schema.prisma`](file:///c:/Users/vidya/Downloads/pg%20management%20system/prisma/schema.prisma).

```sql
-- Core Room and Bed Inventory
CREATE TABLE `Room` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `roomNumber` VARCHAR(20) NOT NULL UNIQUE,
  `floor` INT NOT NULL,
  `capacity` INT NOT NULL,
  `roomType` ENUM('AC', 'NON_AC') NOT NULL DEFAULT 'NON_AC',
  `baseRent` DECIMAL(10,2) NOT NULL,
  `propertyId` INT NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX `idx_room_floor` (`floor`),
  FOREIGN KEY (`propertyId`) REFERENCES `Property`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Bed` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `bedNumber` VARCHAR(20) NOT NULL,
  `roomId` INT NOT NULL,
  `status` ENUM('AVAILABLE', 'OCCUPIED', 'MAINTENANCE') NOT NULL DEFAULT 'AVAILABLE',
  `monthlyRent` DECIMAL(10,2) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `uq_room_bed` (`roomId`, `bedNumber`),
  INDEX `idx_bed_status` (`status`),
  FOREIGN KEY (`roomId`) REFERENCES `Room`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Resident Tenancy & Bed Allocation
CREATE TABLE `BedAssignment` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `bedId` INT NOT NULL,
  `memberId` INT NOT NULL,
  `startDate` DATETIME(3) NOT NULL,
  `endDate` DATETIME(3) NULL,
  `checkOutDate` DATETIME(3) NULL,
  `monthlyRent` DECIMAL(10,2) NOT NULL,
  `depositAmount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `isActive` BOOLEAN NOT NULL DEFAULT TRUE,
  `activeKey` INT GENERATED ALWAYS AS (IF(`isActive`, `bedId`, NULL)) STORED,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `uq_active_bed_assignment` (`activeKey`),
  INDEX `idx_assignment_member` (`memberId`),
  INDEX `idx_assignment_dates` (`startDate`, `endDate`),
  FOREIGN KEY (`bedId`) REFERENCES `Bed`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`memberId`) REFERENCES `Member`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Virtual Generated Columns & Active Tenancy Invariants

### 4.1 The Overbooking Prevention Problem
In hostel management systems, historical bed occupancy records must be preserved for accounting and compliance. However, standard SQL unique constraints on `bedId` prevent assigning a bed to a new resident after an earlier resident departs. Conversely, leaving `bedId` unconstrained risks double-booking a single bed during concurrent web requests.

### 4.2 The MySQL 8.0 Stored Generated Column Solution
StayNest resolves this via a stored virtual generated column and unique index:
```sql
`activeKey` INT GENERATED ALWAYS AS (IF(`isActive`, `bedId`, NULL)) STORED,
UNIQUE INDEX `uq_active_bed_assignment` (`activeKey`)
```

- When an assignment is active (`isActive = true`), `activeKey` equals the bed's integer `bedId`.
- MySQL allows infinite `NULL` values in a unique index, but only **one** non-null value per distinct `bedId`.
- If an administrator attempts to create a second active assignment on the same bed, MySQL immediately rejects the transaction at the database engine level with `ER_DUP_ENTRY` (Error 1062), completely preventing race conditions regardless of application-tier concurrency.
- When a resident checks out, `isActive` is set to `false`, causing `activeKey` to transition to `NULL`, immediately unblocking the bed for future bookings while preserving 100% of the historical tenancy record.

---

## 5. Financial Immutability & Reversal Auditing

### 5.1 Ledger Immutability
In adherence to Double-Entry and Financial Ledger Standards:
- **No Hard Deletes**: The `Payment` and `RentRecord` tables do not permit `DELETE` operations during standard operational execution.
- **Reversals Instead of Deletions**: If a payment is recorded incorrectly (e.g., bounced UPI transaction, erroneous duplicate entry), the payment is reversed via a dedicated `isReversed` ledger state:
  ```sql
  ALTER TABLE `Payment`
    ADD COLUMN `isReversed` BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN `reversalReason` VARCHAR(255) NULL,
    ADD COLUMN `reversedAt` DATETIME(3) NULL,
    ADD COLUMN `reversedByUserId` INT NULL;
  ```
- **Balance Recalculation**: Reversing a payment recalculates the associated `RentRecord.balance` and updates `status` (`PARTIALLY_PAID` or `PENDING`) within an atomic Prisma database transaction (`prisma.$transaction`), preserving audit integrity.

---

## 6. Indexing & Query Optimization Strategy

| Table | Index Columns | Purpose | Type |
| :--- | :--- | :--- | :--- |
| `BedAssignment` | `(activeKey)` | Enforces zero-overbooking invariant | UNIQUE (Stored Generated) |
| `Bed` | `(roomId, bedNumber)` | Prevents duplicate bed numbers per room | UNIQUE B-Tree |
| `Member` | `(email)` | Uniqueness for member portal login | UNIQUE B-Tree |
| `Member` | `(phone)` | Rapid lookup and tenant identification | INDEX B-Tree |
| `RentRecord` | `(memberId, billingPeriod)` | Enforces single bill per resident/month | UNIQUE B-Tree |
| `RentRecord` | `(status, dueDate)` | Accelerates overdue billing notifications | Composite INDEX |
| `Payment` | `(paymentDate)` | Speeds up financial revenue aggregation | INDEX B-Tree |
| `AuditLog` | `(createdAt, userId)` | Powers administrative security log queries | Composite INDEX |

---

## 7. Database Migration & Environment Segregation

StayNest maintains rigorous separation between development, testing, and production databases:
1. **`staynest`**: Primary runtime schema seeded with 1 property, 4 floors, 36 rooms, and 128 physical beds in pristine `AVAILABLE` state (zero mock residents).
2. **`staynest_test`**: Completely isolated automated test database used by the 24 regression test suites.
3. **Automated Verification**:
   - `npm run db:verify`: Validates `staynest` structural integrity and bed counts.
   - `npm run test:db:verify`: Validates `staynest_test` baseline isolation.
