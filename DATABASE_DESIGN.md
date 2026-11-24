# StayNest – Database Architecture & Design Specification

**Database Engine:** MySQL 8.0+  
**Storage Engine:** InnoDB (Strict ACID compliance, Foreign Key enforcement, Row-Level Locking)  
**Character Set:** `utf8mb4`  
**Collation:** `utf8mb4_unicode_ci`  
**ORM:** Prisma ORM  

---

## 1. Architectural Overview

The StayNest database architecture is engineered specifically for single-property PG operations. It enforces relational integrity, prevents race conditions during bed allocations, preserves complete financial and occupancy audit trails, and separates physical room infrastructure from transient tenant stays.

### Key Architectural Pillars
1. **Physical Asset Hierarchy:** Property -> Floors -> Rooms -> Beds.
2. **Occupancy Decoupling:** Physical `beds` remain permanent entities; occupants occupy beds through a time-bounded `bed_assignments` ledger.
3. **Permanent Historical Audit:** Assignment, rent, and payment records are immutable history. Historical records are never deleted on tenant checkout.
4. **Financial Consistency:** Rent records represent deterministic monthly billing snapshots; payments link directly to rent records.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    PROPERTIES ||--o{ FLOORS : "contains"
    PROPERTIES ||--o{ ANNOUNCEMENTS : "broadcasts"
    FLOORS ||--o{ ROOMS : "houses"
    ROOM_TYPES ||--o{ ROOMS : "classifies"
    ROOMS ||--o{ BEDS : "contains"
    ROOMS ||--o{ COMPLAINTS : "targets"
    
    BEDS ||--o{ BED_ASSIGNMENTS : "allocated_in"
    MEMBERS ||--o{ BED_ASSIGNMENTS : "holds"
    MEMBERS ||--o{ RENT_RECORDS : "billed"
    MEMBERS ||--o{ PAYMENTS : "submits"
    MEMBERS ||--o{ COMPLAINTS : "files"
    
    BED_ASSIGNMENTS ||--o{ RENT_RECORDS : "generates"
    RENT_RECORDS ||--o{ PAYMENTS : "settled_by"
    
    COMPLAINTS ||--o{ COMPLAINT_UPDATES : "logs"
    USERS ||--o{ COMPLAINT_UPDATES : "authors"
    USERS ||--o{ ANNOUNCEMENTS : "publishes"
    USERS ||--o{ PAYMENTS : "records"
    USERS ||--o{ NOTIFICATIONS : "receives"

    PROPERTIES {
        int id PK
        string name
        string address
        string city
        string phone
        string email
        datetime created_at
        datetime updated_at
    }

    FLOORS {
        int id PK
        int property_id FK
        int floor_number
        string name
        datetime created_at
        datetime updated_at
    }

    ROOM_TYPES {
        int id PK
        string name
        int sharing_type
        decimal default_monthly_rent
        text description
        datetime created_at
        datetime updated_at
    }

    ROOMS {
        int id PK
        int floor_id FK
        int room_type_id FK
        string room_number
        int capacity
        datetime created_at
        datetime updated_at
    }

    BEDS {
        int id PK
        int room_id FK
        string bed_number
        string bed_code
        enum status
        datetime created_at
        datetime updated_at
    }

    MEMBERS {
        int id PK
        string full_name
        string phone
        string email
        string id_proof_type
        string id_proof_number
        string emergency_contact_name
        string emergency_contact_relation
        string emergency_contact_phone
        enum status
        datetime created_at
        datetime updated_at
    }

    BED_ASSIGNMENTS {
        int id PK
        int bed_id FK
        int member_id FK
        date start_date
        date end_date
        decimal agreed_monthly_rent
        decimal security_deposit
        int rent_due_day
        enum status
        text notes
        datetime created_at
        datetime updated_at
    }

    RENT_RECORDS {
        int id PK
        int member_id FK
        int bed_assignment_id FK
        string billing_period
        date due_date
        decimal base_rent
        decimal penalty_amount
        decimal discount_amount
        decimal total_due
        decimal amount_paid
        enum status
        datetime created_at
        datetime updated_at
    }

    PAYMENTS {
        int id PK
        int rent_record_id FK
        int member_id FK
        decimal amount
        date payment_date
        enum payment_method
        string transaction_reference
        int recorded_by_user_id FK
        text notes
        datetime created_at
        datetime updated_at
    }

    COMPLAINTS {
        int id PK
        int member_id FK
        int room_id FK
        string title
        text description
        enum category
        enum priority
        enum status
        datetime created_at
        datetime updated_at
    }

    COMPLAINT_UPDATES {
        int id PK
        int complaint_id FK
        int author_user_id FK
        text comment
        enum status_transition
        datetime created_at
    }

    ANNOUNCEMENTS {
        int id PK
        int property_id FK
        int author_user_id FK
        string title
        text content
        enum priority
        date expires_at
        datetime created_at
        datetime updated_at
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        string title
        text message
        enum type
        boolean is_read
        string action_url
        datetime created_at
    }

    USERS {
        int id PK
        string name
        string email
        string password_hash
        string phone
        enum role
        datetime created_at
        datetime updated_at
    }
```

---

## 3. Relational Table Specifications

### 3.1 Table: `users`
Stores administrative user accounts (owner and property staff).
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `name`: VARCHAR(100), NOT NULL
  * `email`: VARCHAR(191), NOT NULL, UNIQUE
  * `password_hash`: VARCHAR(255), NOT NULL
  * `phone`: VARCHAR(20), NOT NULL, UNIQUE
  * `role`: ENUM('OWNER', 'MANAGER', 'STAFF'), NOT NULL DEFAULT 'OWNER'
  * `is_active`: BOOLEAN, NOT NULL DEFAULT TRUE
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Indexes:**
  * `idx_users_email`: `(email)`
  * `idx_users_role`: `(role)`

### 3.2 Table: `properties`
Root record for the single Bengaluru PG property.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `name`: VARCHAR(150), NOT NULL
  * `address`: VARCHAR(255), NOT NULL
  * `city`: VARCHAR(100), NOT NULL DEFAULT 'Bengaluru'
  * `state`: VARCHAR(100), NOT NULL DEFAULT 'Karnataka'
  * `pincode`: VARCHAR(10), NOT NULL
  * `contact_phone`: VARCHAR(20), NOT NULL
  * `contact_email`: VARCHAR(191), NOT NULL
  * `rules`: TEXT, NULL
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)

### 3.3 Table: `floors`
Maintains the 4 physical floors of the property.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `property_id`: INT, NOT NULL, FK -> `properties(id)` ON DELETE RESTRICT
  * `floor_number`: INT, NOT NULL (1, 2, 3, or 4)
  * `name`: VARCHAR(50), NOT NULL (e.g., 'Floor 1', 'Floor 2')
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Constraints & Indexes:**
  * `uq_property_floor`: UNIQUE `(property_id, floor_number)`

### 3.4 Table: `room_types`
Classifies standard room configurations and baseline category rents.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `name`: VARCHAR(50), NOT NULL ('Four-Sharing', 'Three-Sharing')
  * `sharing_type`: INT, NOT NULL (4 or 3)
  * `default_monthly_rent`: DECIMAL(10, 2), NOT NULL (₹7,500.00 or ₹8,000.00)
  * `description`: TEXT, NULL
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Constraints & Indexes:**
  * `uq_sharing_type`: UNIQUE `(sharing_type)`

### 3.5 Table: `rooms`
Maintains the 36 physical rooms (9 per floor).
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `floor_id`: INT, NOT NULL, FK -> `floors(id)` ON DELETE RESTRICT
  * `room_type_id`: INT, NOT NULL, FK -> `room_types(id)` ON DELETE RESTRICT
  * `room_number`: VARCHAR(10), NOT NULL ('101' to '409')
  * `capacity`: INT, NOT NULL (4 for rooms 1–5, 3 for rooms 6–9)
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Constraints & Indexes:**
  * `uq_room_number`: UNIQUE `(room_number)`
  * `idx_rooms_floor`: `(floor_id)`
  * `idx_rooms_room_type`: `(room_type_id)`

### 3.6 Table: `beds`
Maintains the 128 physical beds across all 36 rooms.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `room_id`: INT, NOT NULL, FK -> `rooms(id)` ON DELETE RESTRICT
  * `bed_number`: VARCHAR(5), NOT NULL ('A', 'B', 'C', 'D')
  * `bed_code`: VARCHAR(20), NOT NULL ('101-A', '101-B', etc.)
  * `status`: ENUM('AVAILABLE', 'OCCUPIED', 'MAINTENANCE'), NOT NULL DEFAULT 'AVAILABLE'
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Constraints & Indexes:**
  * `uq_room_bed`: UNIQUE `(room_id, bed_number)`
  * `uq_bed_code`: UNIQUE `(bed_code)`
  * `idx_beds_status`: `(status)`

### 3.7 Table: `members`
Stores personal and identity data for all registered PG tenants.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `full_name`: VARCHAR(150), NOT NULL
  * `phone`: VARCHAR(20), NOT NULL, UNIQUE
  * `email`: VARCHAR(191), NULL
  * `id_proof_type`: VARCHAR(50), NOT NULL DEFAULT 'Aadhaar'
  * `id_proof_number`: VARCHAR(50), NOT NULL
  * `emergency_contact_name`: VARCHAR(150), NOT NULL
  * `emergency_contact_relation`: VARCHAR(50), NOT NULL
  * `emergency_contact_phone`: VARCHAR(20), NOT NULL
  * `status`: ENUM('ACTIVE', 'INACTIVE'), NOT NULL DEFAULT 'ACTIVE'
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Indexes:**
  * `idx_members_phone`: `(phone)`
  * `idx_members_status`: `(status)`

### 3.8 Table: `bed_assignments`
The critical audit ledger tracking tenant occupancy. Contains active and historical stays.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `bed_id`: INT, NOT NULL, FK -> `beds(id)` ON DELETE RESTRICT
  * `member_id`: INT, NOT NULL, FK -> `members(id)` ON DELETE RESTRICT
  * `start_date`: DATE, NOT NULL
  * `end_date`: DATE, NULL
  * `agreed_monthly_rent`: DECIMAL(10, 2), NOT NULL
  * `security_deposit`: DECIMAL(10, 2), NOT NULL DEFAULT 0.00
  * `rent_due_day`: INT, NOT NULL DEFAULT 5
  * `status`: ENUM('ACTIVE', 'TERMINATED'), NOT NULL DEFAULT 'ACTIVE'
  * `notes`: TEXT, NULL
  * `active_bed_id`: INT GENERATED ALWAYS AS (IF(status = 'ACTIVE', bed_id, NULL)) STORED
  * `active_member_id`: INT GENERATED ALWAYS AS (IF(status = 'ACTIVE', member_id, NULL)) STORED
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Constraints & Indexes:**
  * `uq_active_bed`: UNIQUE `(active_bed_id)` (Guarantees strictly at most 1 active assignment per bed)
  * `uq_active_member`: UNIQUE `(active_member_id)` (Guarantees strictly at most 1 active assignment per member)
  * `idx_assignment_bed`: `(bed_id)`
  * `idx_assignment_member`: `(member_id)`
  * `idx_assignment_status`: `(status)`

### 3.9 Table: `rent_records`
Deterministic monthly billing records generated per tenant.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `member_id`: INT, NOT NULL, FK -> `members(id)` ON DELETE RESTRICT
  * `bed_assignment_id`: INT, NOT NULL, FK -> `bed_assignments(id)` ON DELETE RESTRICT
  * `billing_period`: VARCHAR(7), NOT NULL (e.g., '2026-11' in YYYY-MM format)
  * `due_date`: DATE, NOT NULL
  * `base_rent`: DECIMAL(10, 2), NOT NULL
  * `penalty_amount`: DECIMAL(10, 2), NOT NULL DEFAULT 0.00
  * `discount_amount`: DECIMAL(10, 2), NOT NULL DEFAULT 0.00
  * `total_due`: DECIMAL(10, 2), NOT NULL
  * `amount_paid`: DECIMAL(10, 2), NOT NULL DEFAULT 0.00
  * `status`: ENUM('PENDING', 'PARTIALLY_PAID', 'PAID', 'OVERDUE'), NOT NULL DEFAULT 'PENDING'
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Constraints & Indexes:**
  * `uq_member_billing_period`: UNIQUE `(member_id, billing_period)` (Prevents duplicate bills)
  * `idx_rent_status`: `(status)`
  * `idx_rent_billing_period`: `(billing_period)`

### 3.10 Table: `payments`
Immutable record of all incoming financial settlements.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `rent_record_id`: INT, NOT NULL, FK -> `rent_records(id)` ON DELETE RESTRICT
  * `member_id`: INT, NOT NULL, FK -> `members(id)` ON DELETE RESTRICT
  * `amount`: DECIMAL(10, 2), NOT NULL
  * `payment_date`: DATE, NOT NULL
  * `payment_method`: ENUM('CASH', 'UPI', 'BANK_TRANSFER'), NOT NULL
  * `transaction_reference`: VARCHAR(100), NULL
  * `recorded_by_user_id`: INT, NOT NULL, FK -> `users(id)` ON DELETE RESTRICT
  * `notes`: TEXT, NULL
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Constraints & Indexes:**
  * `idx_payments_rent_record`: `(rent_record_id)`
  * `idx_payments_member`: `(member_id)`
  * `idx_payments_date`: `(payment_date)`

### 3.11 Table: `complaints`
Maintenance and facility issue tickets.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `member_id`: INT, NOT NULL, FK -> `members(id)` ON DELETE RESTRICT
  * `room_id`: INT, NOT NULL, FK -> `rooms(id)` ON DELETE RESTRICT
  * `title`: VARCHAR(150), NOT NULL
  * `description`: TEXT, NOT NULL
  * `category`: ENUM('ELECTRICAL', 'PLUMBING', 'WIFI', 'CLEANING', 'CARPENTRY', 'FOOD', 'OTHER'), NOT NULL
  * `priority`: ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT'), NOT NULL DEFAULT 'MEDIUM'
  * `status`: ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'), NOT NULL DEFAULT 'OPEN'
  * `resolved_at`: DATETIME(3), NULL
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Indexes:**
  * `idx_complaints_status`: `(status)`
  * `idx_complaints_member`: `(member_id)`
  * `idx_complaints_room`: `(room_id)`

### 3.12 Table: `complaint_updates`
Audit trail of comments, notes, and status transitions for complaints.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `complaint_id`: INT, NOT NULL, FK -> `complaints(id)` ON DELETE CASCADE
  * `author_user_id`: INT, NOT NULL, FK -> `users(id)` ON DELETE RESTRICT
  * `comment`: TEXT, NOT NULL
  * `status_transition`: ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'), NULL
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
* **Indexes:**
  * `idx_updates_complaint`: `(complaint_id)`

### 3.13 Table: `announcements`
Broadcast notices displayed on the member portal and dashboard.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `property_id`: INT, NOT NULL, FK -> `properties(id)` ON DELETE RESTRICT
  * `author_user_id`: INT, NOT NULL, FK -> `users(id)` ON DELETE RESTRICT
  * `title`: VARCHAR(200), NOT NULL
  * `content`: TEXT, NOT NULL
  * `priority`: ENUM('NORMAL', 'IMPORTANT', 'CRITICAL'), NOT NULL DEFAULT 'NORMAL'
  * `expires_at`: DATE, NULL
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
  * `updated_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
* **Indexes:**
  * `idx_announcements_property`: `(property_id)`
  * `idx_announcements_priority`: `(priority)`

### 3.14 Table: `notifications`
System alerts generated for owner and operational monitoring.
* **Primary Key:** `id` (INT AUTO_INCREMENT)
* **Columns:**
  * `id`: INT, PK
  * `user_id`: INT, NOT NULL, FK -> `users(id)` ON DELETE CASCADE
  * `title`: VARCHAR(150), NOT NULL
  * `message`: TEXT, NOT NULL
  * `type`: ENUM('RENT_DUE', 'PAYMENT_RECEIVED', 'NEW_COMPLAINT', 'MAINTENANCE_ALERT', 'GENERAL'), NOT NULL
  * `is_read`: BOOLEAN, NOT NULL DEFAULT FALSE
  * `action_url`: VARCHAR(255), NULL
  * `created_at`: DATETIME(3), NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
* **Indexes:**
  * `idx_notifications_user_read`: `(user_id, is_read)`

---

## 4. Business Rules & Database Enforcement Mechanisms

### Rule 1: One Active Occupant Per Bed
* **Requirement:** A bed can have at most one active occupant at any point in time.
* **Database Level:** Enforced via MySQL generated column `active_bed_id` with `UNIQUE KEY uq_active_bed (active_bed_id)`. When `status = 'ACTIVE'`, `active_bed_id = bed_id`. In MySQL InnoDB, unique constraints allow multiple `NULL` values. Therefore, unlimited `TERMINATED` assignments (where `active_bed_id` evaluates to `NULL`) can exist, but exactly zero or one `ACTIVE` row can exist for that bed.
* **Application Level:** Bed assignment queries lock the bed row (`FOR UPDATE`) and verify that `status == AVAILABLE`.

### Rule 2: One Active Bed Assignment Per Member
* **Requirement:** A member cannot be assigned to multiple beds simultaneously.
* **Database Level:** Enforced via MySQL generated column `active_member_id` with `UNIQUE KEY uq_active_member (active_member_id)`. When `status = 'ACTIVE'`, `active_member_id = member_id`. If `status = 'TERMINATED'`, the value is `NULL`.

### Rule 3: Assignment History Preservation
* **Requirement:** Historical occupancy records must never be lost.
* **Enforcement:** Foreign key constraints on `bed_assignments` use `ON DELETE RESTRICT`. Member move-outs are strictly performed by setting `end_date = CURRENT_DATE` and `status = 'TERMINATED'`. The record remains permanently in `bed_assignments`.

### Rule 4: Rent is Per Member Per Month
* **Requirement:** Rent is calculated on an individual tenant basis, not aggregated per room.
* **Enforcement:** `rent_records` links directly to `member_id` and `bed_assignment_id`. Billing periods are standardized to calendar months (`YYYY-MM`).

### Rule 5 & 6: Default Category Rates & Individually Agreed Rent
* **Requirement:** Baseline category rates (₹7,500 for 4-sharing, ₹8,000 for 3-sharing) populate the UI default, but the owner may agree upon a custom rate with a member.
* **Enforcement:** `room_types.default_monthly_rent` stores the reference baseline. When an assignment is created, `agreed_monthly_rent` is frozen into `bed_assignments`. When `rent_records` are generated, they inherit `agreed_monthly_rent` into `base_rent`.

### Rule 7: Prevent Duplicate Monthly Rent Records
* **Requirement:** A member cannot be billed twice for the same month.
* **Database Level:** `rent_records` has `UNIQUE KEY uq_member_billing_period (member_id, billing_period)`. Any repeated attempt to generate rent for the same period triggers a MySQL error 1062 (Duplicate entry), ensuring strict idempotency.

### Rule 8: Preserve Payment History
* **Requirement:** All payments must be permanently auditable.
* **Enforcement:** `payments` uses `ON DELETE RESTRICT`. A payment record can never be purged if it references a rent record.

### Rule 9: No Historical Record Deletions on Move-Out
* **Requirement:** Vacating a bed must not delete assignments, bills, or complaints.
* **Enforcement:** Soft status transitions only. Moving out sets `bed_assignments.status = 'TERMINATED'`, `members.status = 'INACTIVE'` (if moving out completely), and `beds.status = 'AVAILABLE'`.

### Rule 10: Concurrency & Transaction Safety
* **Requirement:** Prevent two simultaneous requests from booking the same bed.
* **Enforcement:** Bed allocation uses an explicit ACID transaction:
```sql
START TRANSACTION;
-- 1. Acquire exclusive pessimistic lock on the target bed
SELECT id, status FROM beds WHERE id = :bed_id FOR UPDATE;

-- 2. Validate bed is available
-- If status != 'AVAILABLE', ROLLBACK and abort.

-- 3. Update bed status
UPDATE beds SET status = 'OCCUPIED' WHERE id = :bed_id;

-- 4. Insert assignment record
INSERT INTO bed_assignments (bed_id, member_id, start_date, agreed_monthly_rent, security_deposit, rent_due_day, status)
VALUES (:bed_id, :member_id, :start_date, :agreed_rent, :security_deposit, :due_day, 'ACTIVE');

COMMIT;
```

### Rule 11: Active Assignment Uniqueness in MySQL & Prisma
* In pure MySQL, the generated column approach is the industry gold standard for partial uniqueness.
* In Prisma schema, since Prisma doesn't natively generate MySQL virtual column syntax in basic introspection, the schema establishes:
  1. A composite unique constraint or filtered uniqueness documentation.
  2. The custom migration executes the DDL:
  ```sql
  ALTER TABLE `bed_assignments` 
    ADD COLUMN `active_bed_id` INT GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `bed_id`, NULL)) STORED,
    ADD CONSTRAINT `uq_active_bed` UNIQUE (`active_bed_id`);

  ALTER TABLE `bed_assignments` 
    ADD COLUMN `active_member_id` INT GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `member_id`, NULL)) STORED,
    ADD CONSTRAINT `uq_active_member` UNIQUE (`active_member_id`);
  ```
  3. Prisma application logic guarantees that any assignment is wrapped in an interactive `prisma.$transaction` that queries active assignments before inserting.
