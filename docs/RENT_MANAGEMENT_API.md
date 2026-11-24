# StayNest – Phase 6A: Monthly Rent Generation & Rent Record Management API Specification

This document details the RESTful APIs, business rules, financial snapshot immutability, concurrency safeguards, and automated overdue status management implemented in Phase 6A of the StayNest PG management system.

---

## 1. Overview & Core Philosophy

StayNest is designed for a single PG facility in Bengaluru (36 rooms, 128 beds across 4 floors).
Phase 6A provides deterministic, concurrency-safe monthly rent generation and record management:

- **Snapshot Immutability:** Generated rent records permanently freeze the member's individually agreed monthly rent (`agreedMonthlyRent`). Future rent renegotiations or bed reassignments never alter previously generated billing records.
- **Strict Billing Period Standardization:** All billing periods are tracked via calendar months formatted as `"YYYY-MM"` (e.g., `"2026-11"`).
- **Two-Level Duplicate Prevention:** Application-level deduplication paired with a hard MySQL unique constraint `uq_member_billing_period (member_id, billing_period)`.
- **Dynamic Overdue Automation:** Unpaid records whose due date has passed automatically transition from `PENDING` to `OVERDUE` during list, detail, and summary queries. Settled (`PAID`) and partially settled (`PARTIALLY_PAID`) records are permanently protected from overdue transitions.
- **Zero Mock / Fake Data:** Strict preservation of the database state. Payments remain unrecorded in Phase 6A (deferred to Phase 6B).

---

## 2. Business Rules & Eligibility Policies

### 2.1 Eligible Members
Rent is generated exclusively for members who meet all of the following criteria:
1. `member.status === 'ACTIVE'`. Inactive members (e.g., moved out) are excluded.
2. The member holds a bed assignment that covers the **first day of the billing month** (`startDate <= YYYY-MM-01`).
3. The assignment was not terminated prior to the start of the billing month (`endDate === null` OR `endDate >= YYYY-MM-01`).

### 2.2 Mid-Month Joining Policy (Phase 6A Policy)
- Members whose assignment begins **after the 1st day of the month** (e.g., Nov 2 or Nov 15) are skipped from automatic full-month rent generation.
- StayNest strictly avoids silent or unverified proration. Mid-month joinees are tracked as skipped (`JOINED_AFTER_FIRST_OF_MONTH_OR_NO_ASSIGNMENT`) for explicit manual review or Phase 6B handling.

### 2.3 Mid-Month Move-Out & Termination Policy
- A member who moves out or is reassigned during the month remains eligible for that month's rent if their assignment covered the 1st of the month.
- The rent record links to the assignment that was effective on the 1st of the month.

### 2.4 Snapshot Rent Amount
- `baseRent` and `totalDue` are initialized to `assignment.agreedMonthlyRent`.
- The default room-type rent is never used when an individual agreed rent exists.
- In Phase 6A, `penaltyAmount = 0.00`, `discountAmount = 0.00`, and `amountPaid = 0.00`.

### 2.5 Due Date & Overdue Handling
- Default due day: **5th** of each billing month. Configurable between 1 and 28.
- Due date calculation: `YYYY-MM-{dueDay}` at UTC midnight.
- When `dueDate < today` (based on Bengaluru PG local calendar date):
  - Any unpaid record (`status === 'PENDING'`) automatically transitions to `'OVERDUE'`.
  - Records with status `'PAID'` or `'PARTIALLY_PAID'` are never altered.

---

## 3. Database Schema & Indexes

### 3.1 Model: `RentRecord` (`rent_records`)
```prisma
model RentRecord {
  id              Int        @id @default(autoincrement())
  memberId        Int        @map("member_id")
  bedAssignmentId Int        @map("bed_assignment_id")
  billingPeriod   String     @map("billing_period") @db.VarChar(7) // Format: "YYYY-MM"
  dueDate         DateTime   @map("due_date") @db.Date
  baseRent        Decimal    @map("base_rent") @db.Decimal(10, 2)
  penaltyAmount   Decimal    @default(0.00) @map("penalty_amount") @db.Decimal(10, 2)
  discountAmount  Decimal    @default(0.00) @map("discount_amount") @db.Decimal(10, 2)
  totalDue        Decimal    @map("total_due") @db.Decimal(10, 2)
  amountPaid      Decimal    @default(0.00) @map("amount_paid") @db.Decimal(10, 2)
  status          RentStatus @default(PENDING)
  createdAt       DateTime   @default(now()) @map("created_at")
  updatedAt       DateTime   @updatedAt @map("updated_at")

  member        Member        @relation(fields: [memberId], references: [id], onDelete: Restrict)
  bedAssignment BedAssignment @relation(fields: [bedAssignmentId], references: [id], onDelete: Restrict)
  payments      Payment[]

  @@unique([memberId, billingPeriod], map: "uq_member_billing_period")
  @@index([status], map: "idx_rent_status")
  @@index([billingPeriod], map: "idx_rent_billing_period")
  @@index([dueDate], map: "idx_rent_due_date")
  @@map("rent_records")
}
```

### 3.2 Constraints & Foreign Keys
- `uq_member_billing_period`: Unique index on `(member_id, billing_period)` preventing duplicate billing per tenant.
- Foreign keys with `ON DELETE RESTRICT`: Neither member nor bed assignment can be deleted while referenced by financial records.
- `idx_rent_due_date`: High-performance index for overdue evaluations.

---

## 4. API Endpoints

All endpoints require authentication and owner authorization:
- `Authorization: Bearer <token>` or HTTP-only `staynest_token` cookie.
- Required role: `OWNER`.

```
Base URL: /api/rent
```

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/rent/generate` | Generate monthly rent records for eligible members |
| `GET` | `/api/rent` | List rent records with filtering and pagination |
| `GET` | `/api/rent/summary` | Get aggregated rent metrics (total, pending, overdue) |
| `GET` | `/api/rent/:rentId` | Retrieve complete details of a specific rent record |

---

### 4.1 Generate Monthly Rent

**`POST /api/rent/generate`**

#### Request Headers
```http
Content-Type: application/json
Cookie: staynest_token=<jwt_token>
```

#### Request Body
```json
{
  "billingMonth": 11,
  "billingYear": 2026,
  "dueDay": 5
}
```

| Field | Type | Required | Description | Constraints |
| :--- | :--- | :--- | :--- | :--- |
| `billingMonth` | `number` | Yes | Calendar billing month | Integer, 1–12 |
| `billingYear` | `number` | Yes | Calendar billing year | Integer, 2000–2100 |
| `dueDay` | `number` | No | Rent payment due day | Integer, 1–28 (default: `5`) |

#### Response (`200 OK`)
```json
{
  "success": true,
  "message": "Monthly rent generation completed",
  "data": {
    "billingMonth": 11,
    "billingYear": 2026,
    "generatedCount": 12,
    "skippedCount": 2,
    "failedCount": 0,
    "skippedDetails": [
      {
        "memberId": 5,
        "memberName": "Divya Nair",
        "reason": "JOINED_AFTER_FIRST_OF_MONTH_OR_NO_ASSIGNMENT"
      },
      {
        "memberId": 6,
        "memberName": "Aarav Sharma",
        "reason": "RENT_ALREADY_EXISTS"
      }
    ]
  },
  "timestamp": "2026-11-24T17:28:53.748Z"
}
```

#### Idempotency & Concurrency Guarantees
- Re-running generation for the same period produces `generatedCount: 0` and increments `skippedCount`.
- Concurrent generation requests running simultaneously catch Prisma `P2002` violations gracefully, preventing double billing and returning clean counts without 500 errors.

---

### 4.2 List Rent Records

**`GET /api/rent`**

#### Query Parameters
| Parameter | Type | Required | Description | Example |
| :--- | :--- | :--- | :--- | :--- |
| `page` | `number` | No | Page number (default: `1`) | `1` |
| `limit` | `number` | No | Records per page (default: `10`, max: `100`) | `10` |
| `billingMonth` | `number` | No | Filter by month (1–12) | `11` |
| `billingYear` | `number` | No | Filter by year | `2026` |
| `status` | `string` | No | Filter by status (`PENDING`, `OVERDUE`, `PAID`, `PARTIALLY_PAID`) | `PENDING` |
| `search` | `string` | No | Case-insensitive member name or phone search | `Aarav` |
| `floorId` | `number` | No | Filter by floor ID | `1` |
| `roomId` | `number` | No | Filter by room ID | `2` |

#### Response (`200 OK`)
```json
{
  "success": true,
  "message": "Rent records retrieved successfully",
  "data": {
    "records": [
      {
        "id": 1,
        "memberId": 1,
        "bedAssignmentId": 1,
        "billingPeriod": "2026-11",
        "billingMonth": 11,
        "billingYear": 2026,
        "dueDate": "2026-11-05",
        "baseRent": 7200,
        "penaltyAmount": 0,
        "discountAmount": 0,
        "totalDue": 7200,
        "amountDue": 7200,
        "amountPaid": 0,
        "status": "OVERDUE",
        "createdAt": "2026-11-24T17:28:53.748Z",
        "updatedAt": "2026-11-24T17:28:53.748Z",
        "member": {
          "id": 1,
          "fullName": "Aarav Sharma",
          "phone": "+919876500001",
          "email": "aarav@example.com",
          "status": "ACTIVE"
        },
        "bedAssignment": {
          "id": 1,
          "agreedMonthlyRent": 7200,
          "rentDueDay": 5,
          "status": "ACTIVE",
          "bed": {
            "id": 1,
            "bedNumber": "101-A",
            "bedCode": "F1-R1-B1",
            "status": "OCCUPIED",
            "room": {
              "id": 1,
              "roomNumber": "101",
              "floor": {
                "id": 1,
                "floorNumber": 1,
                "name": "First Floor"
              }
            }
          }
        },
        "payments": []
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 10,
      "totalPages": 1
    }
  },
  "timestamp": "2026-11-24T17:28:54.000Z"
}
```

---

### 4.3 Get Rent Record Details

**`GET /api/rent/:rentId`**

#### URL Parameters
- `rentId` (`number`, required): Database primary key of the rent record.

#### Response (`200 OK`)
```json
{
  "success": true,
  "message": "Rent record retrieved successfully",
  "data": {
    "rentRecord": {
      "id": 1,
      "memberId": 1,
      "bedAssignmentId": 1,
      "billingPeriod": "2026-11",
      "billingMonth": 11,
      "billingYear": 2026,
      "dueDate": "2026-11-05",
      "baseRent": 7200,
      "penaltyAmount": 0,
      "discountAmount": 0,
      "totalDue": 7200,
      "amountDue": 7200,
      "amountPaid": 0,
      "status": "OVERDUE",
      "createdAt": "2026-11-24T17:28:53.748Z",
      "updatedAt": "2026-11-24T17:28:53.748Z",
      "member": {
        "id": 1,
        "fullName": "Aarav Sharma",
        "phone": "+919876500001",
        "email": "aarav@example.com",
        "status": "ACTIVE",
        "idProofType": "Aadhaar",
        "idProofNumberMasked": "XXXXXXXX3333"
      },
      "bedAssignment": {
        "id": 1,
        "agreedMonthlyRent": 7200,
        "rentDueDay": 5,
        "status": "ACTIVE",
        "bed": {
          "id": 1,
          "bedNumber": "101-A",
          "bedCode": "F1-R1-B1",
          "status": "OCCUPIED",
          "room": {
            "id": 1,
            "roomNumber": "101",
            "floor": {
              "id": 1,
              "floorNumber": 1,
              "name": "First Floor"
            }
          }
        }
      },
      "payments": []
    }
  },
  "timestamp": "2026-11-24T17:28:54.000Z"
}
```

#### Security & Privacy Protections
- `idProofNumber` is masked to `XXXXXXXX3333`.
- User passwords, token versions, and JWT secrets are excluded from all database queries and JSON payloads.

---

### 4.4 Get Rent Summary

**`GET /api/rent/summary`**

#### Query Parameters
- `billingMonth` (`number`, optional): Defaults to current local calendar month.
- `billingYear` (`number`, optional): Defaults to current local calendar year.

#### Response (`200 OK`)
```json
{
  "success": true,
  "message": "Rent summary retrieved successfully",
  "data": {
    "billingMonth": 11,
    "billingYear": 2026,
    "billingPeriod": "2026-11",
    "totalRentGenerated": 15200,
    "billedMembersCount": 2,
    "pendingRentAmount": 0,
    "overdueRentAmount": 15200,
    "paidAmount": 0,
    "pendingRecordCount": 0,
    "overdueRecordCount": 2,
    "paidRecordCount": 0,
    "partiallyPaidRecordCount": 0
  },
  "timestamp": "2026-11-24T17:28:54.000Z"
}
```

---

## 5. Domain Error Codes

| Error Code | HTTP Status | Description |
| :--- | :--- | :--- |
| `VALIDATION_ERROR` | `400 Bad Request` | Missing or out-of-range parameter (`billingMonth`, `billingYear`, `dueDay`) |
| `RENT_RECORD_NOT_FOUND` | `404 Not Found` | The requested rent record ID does not exist |
| `AUTH_REQUIRED` | `401 Unauthorized` | Missing, expired, or revoked authentication session |
| `FORBIDDEN` | `403 Forbidden` | Authenticated user lacks `OWNER` authorization |

---

## 6. Phase 6B Payment Integration Architecture

In Phase 6B (Payment Management), payment recording will integrate directly with `RentRecord`:
1. `Payment` entries (`amount`, `paymentDate`, `paymentMethod`, `transactionReference`) will link to `rentRecordId`.
2. A database transaction will sum payments for that `rentRecordId`:
   - If `amountPaid === 0`: Status remains `PENDING` (or `OVERDUE` if past due date).
   - If `0 < amountPaid < totalDue`: Status transitions to `PARTIALLY_PAID`.
   - If `amountPaid >= totalDue`: Status transitions to `PAID`.
3. Overdue automation will respect `PAID` and `PARTIALLY_PAID` statuses, ensuring collected revenue is never marked overdue.
