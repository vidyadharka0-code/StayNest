# StayNest – Database Architecture & Schema Design

## 1. Overview & Data Model Philosophy

StayNest is an institutional-grade, single-property Paying Guest (PG) Hostel Management System engineered with MySQL 8.0 and Prisma ORM. The relational data architecture enforces strict referential integrity, absolute accounting immutability, transactional atomicity, and high auditability for hostel administration in Bengaluru, Karnataka, India.

```mermaid
erDiagram
    PROPERTIES ||--|{ ROOMS : contains
    PROPERTIES ||--|{ EXPENSES : records
    PROPERTIES ||--|{ USERS : employs
    ROOMS ||--|{ BEDS : contains
    BEDS ||--o{ BED_ASSIGNMENTS : allocates
    MEMBERS ||--|{ BED_ASSIGNMENTS : occupies
    MEMBERS ||--o{ RENT_RECORDS : invoiced
    MEMBERS ||--o{ PAYMENTS : pays
    MEMBERS ||--o{ COMPLAINTS : files
    RENT_RECORDS ||--o{ PAYMENTS : collects
    USERS ||--o{ COMPLAINT_UPDATES : actions
    USERS ||--o{ AUDIT_LOGS : tracks
```

---

## 2. Entity Relational Architecture

### 2.1 Core Relational Entities

1. **`properties`**: The single physical root facility (`StayNest PG`), managing operational metadata, capacity ceilings, and configuration.
2. **`floors`**: Physical floor structures partitioned within the property.
3. **`room_types`**: Capacity definitions (Three-Sharing, Four-Sharing) with standard base rent amounts.
4. **`rooms`**: Physical room units tied to floors, room types, and air-conditioning configurations (`AC`, `NON_AC`).
5. **`beds`**: Individual sleeping inventory units (`AVAILABLE`, `OCCUPIED`, `MAINTENANCE`).
6. **`members`**: Resident entity capturing identity, KYC documents, guardian details, and tenancy status (`ACTIVE`, `INACTIVE`, `NOTICE_PERIOD`).
7. **`bed_assignments`**: Tenancy contracts linking a `member` to a `bed` over a defined temporal range (`start_date`, `end_date`), recording advance security deposit and agreed monthly rent lock.
8. **`rent_records`**: Monthly billing ledger items generated per resident period (`billing_period` in `YYYY-MM`), computing monthly rent, utility arrears, maintenance fees, total due, amount paid, and billing status (`PENDING`, `PARTIALLY_PAID`, `PAID`, `OVERDUE`).
9. **`payments`**: Financial transaction ledger capturing rent settlements, payment channels (`CASH`, `UPI`, `BANK_TRANSFER`), and immutable reversal tracking (`is_reversed`, `reversal_reason`, `reversed_at`, `reversed_by_user_id`).
10. **`expenses`**: Property-level operational expenditures categorized by utility, municipal, maintenance, and administrative cost centers.
11. **`complaints` & `complaint_updates`**: Resident service ticket ledger supporting timeline comments, status transitions (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`), and resolution audit logging.
12. **`announcements`**: Broadcast communications targeting all residents or floor-isolated cohorts.
13. **`users`**: Administrative staff and resident identity credentials, bcrypt password hashes, RBAC roles (`OWNER`, `MANAGER`, `MEMBER`), account status lifecycle (`PENDING_ACTIVATION`, `ACTIVE`, `SUSPENDED`, `DEACTIVATED`), unique foreign key link to `members(id)`, and token version control (`token_version`).
14. **`account_tokens`**: Cryptographically secure, single-use activation and password recovery tokens stored exclusively as SHA-256 hashes (`token_hash`), with lifecycle tracking (`type`, `expires_at`, `used_at`, `revoked_at`).
15. **`notifications`**: Resident alert notifications linked to announcements, rent invoices, and complaints.

---

## 3. MySQL 8.0 Schema Specification (DDL)

The production schema is managed via declarative Prisma migrations under [`prisma/schema.prisma`](file:///c:/Users/vidya/Downloads/pg%20management%20system/prisma/schema.prisma) and [`prisma/migrations/0_init/migration.sql`](file:///c:/Users/vidya/Downloads/pg%20management%20system/prisma/migrations/0_init/migration.sql).

```sql
-- Core Room and Bed Inventory
CREATE TABLE IF NOT EXISTS `rooms` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `room_number` VARCHAR(20) NOT NULL UNIQUE,
  `floor_id` INT NOT NULL,
  `room_type_id` INT NOT NULL,
  `room_type` ENUM('AC', 'NON_AC') NOT NULL DEFAULT 'NON_AC',
  `base_rent` DECIMAL(10,2) NOT NULL,
  `property_id` INT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX `idx_rooms_floor` (`floor_id`),
  FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `beds` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `bed_number` VARCHAR(20) NOT NULL,
  `bed_code` VARCHAR(50) NOT NULL UNIQUE,
  `room_id` INT NOT NULL,
  `status` ENUM('AVAILABLE', 'OCCUPIED', 'MAINTENANCE') NOT NULL DEFAULT 'AVAILABLE',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `uq_room_bed` (`room_id`, `bed_number`),
  INDEX `idx_beds_status` (`status`),
  FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Resident Tenancy & Bed Allocation (With Stored Generated Columns)
CREATE TABLE IF NOT EXISTS `bed_assignments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `bed_id` INT NOT NULL,
  `member_id` INT NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NULL,
  `agreed_monthly_rent` DECIMAL(10,2) NOT NULL,
  `security_deposit` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `rent_due_day` INT NOT NULL DEFAULT 5,
  `status` ENUM('ACTIVE', 'TERMINATED') NOT NULL DEFAULT 'ACTIVE',
  `notes` TEXT NULL,
  `active_bed_id` INT GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `bed_id`, NULL)) STORED,
  `active_member_id` INT GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `member_id`, NULL)) STORED,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `uq_active_bed` (`active_bed_id`),
  UNIQUE INDEX `uq_active_member` (`active_member_id`),
  INDEX `idx_assignment_bed` (`bed_id`),
  INDEX `idx_assignment_member` (`member_id`),
  INDEX `idx_assignment_status` (`status`),
  FOREIGN KEY (`bed_id`) REFERENCES `beds`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Stored Generated Columns & Concurrency Safety

### 4.1 The Dual Overbooking & Multi-Assignment Prevention Problem
In hostel property management:
1. A physical bed must never be assigned to more than one active resident simultaneously.
2. A single resident must never hold more than one active bed assignment at any time.
3. Historical tenancy records must never be deleted when a resident moves out or reassigns beds.

Standard unique constraints on `bed_id` or `member_id` would permanently block historical re-assignments. Conversely, omitting database-level unique constraints leaves the system vulnerable to race conditions under concurrent API requests.

### 4.2 The MySQL 8.0 Stored Virtual Generated Column Solution
StayNest resolves this via **two stored generated columns** on the `bed_assignments` table:
```sql
`active_bed_id` INT GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `bed_id`, NULL)) STORED,
`active_member_id` INT GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `member_id`, NULL)) STORED,

UNIQUE INDEX `uq_active_bed` (`active_bed_id`),
UNIQUE INDEX `uq_active_member` (`active_member_id`)
```

- When an assignment is active (`status = 'ACTIVE'`), `active_bed_id` evaluates to `bed_id` and `active_member_id` evaluates to `member_id`.
- MySQL allows multiple `NULL` values in a unique index, but only **one** non-null value per integer key.
- If concurrent requests attempt to assign the same bed or the same resident, MySQL immediately rejects the second transaction with `ER_DUP_ENTRY` (Error 1062 / Prisma `P2002`).
- When a resident vacates or moves to another room, `status` updates to `'TERMINATED'`, causing `active_bed_id` and `active_member_id` to evaluate to `NULL`. This immediately releases both the bed and member for future assignments while preserving 100% of historical audit data.

---

## 5. Financial Immutability & Reversal Auditing

### 5.1 Ledger Immutability
In adherence to double-entry and financial ledger standards:
- **No Hard Deletes**: The `payments` and `rent_records` tables do not permit `DELETE` operations during operational workflows.
- **Reversals Instead of Deletions**: Erroneous payments are marked with immutable reversal metadata:
  ```sql
  ALTER TABLE `payments`
    ADD COLUMN `is_reversed` BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN `reversal_reason` VARCHAR(255) NULL,
    ADD COLUMN `reversed_at` DATETIME(3) NULL,
    ADD COLUMN `reversed_by_user_id` INT NULL;
  ```
- **Atomic Balance Recalculation**: Reversing a payment recalculates the associated `rent_records.amount_paid` and dynamically transitions status (`PARTIALLY_PAID`, `PENDING`, or `OVERDUE`) within an atomic Prisma transaction wrapped in a MySQL pessimistic row lock (`FOR UPDATE`).

---

## 6. Indexing & Query Optimization Strategy

| Table | Index Columns | Purpose | Type |
| :--- | :--- | :--- | :--- |
| `bed_assignments` | `(active_bed_id)` | Enforces zero bed overbooking | UNIQUE (Stored Generated) |
| `bed_assignments` | `(active_member_id)` | Enforces zero multiple member assignments | UNIQUE (Stored Generated) |
| `beds` | `(room_id, bed_number)` | Prevents duplicate bed numbers within a room | UNIQUE B-Tree |
| `members` | `(phone)` | Primary resident lookup & login resolution | UNIQUE B-Tree |
| `rent_records` | `(member_id, billing_period)` | Enforces single bill per resident per month | UNIQUE Composite |
| `rent_records` | `(status, due_date)` | Accelerates overdue billing notifications | Composite INDEX |
| `payments` | `(payment_date)` | Speeds up financial revenue aggregation | INDEX B-Tree |
| `complaints` | `(status, created_at)` | Accelerates SLA ticket filtering | Composite INDEX |
| `account_tokens` | `(token_hash)` | Rapid lookups and single-use token verification | UNIQUE B-Tree |
| `account_tokens` | `(user_id, type)` | Invalidation of prior tokens upon resend/reset | Composite INDEX |
| `users` | `(member_id)` | Strict 1-to-1 resident identity linkage | UNIQUE B-Tree |

---

## 7. Database Migration & Environment Segregation

StayNest maintains rigorous separation between development and automated testing databases:
1. **`staynest`**: Primary runtime development schema seeded with 1 property, 4 floors, 36 rooms, and 128 physical beds in pristine `AVAILABLE` state (zero mock residents).
2. **`staynest_test`**: Completely isolated automated test database used by the 24 regression test suites.
3. **Automated Verification**:
   - `npm run db:verify`: Validates `staynest` structural integrity and bed counts.
   - `npm run test:db:verify`: Validates `staynest_test` baseline isolation post-test.
