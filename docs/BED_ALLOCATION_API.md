# StayNest – Bed Allocation, Reassignment & Move-Out API Specification (Phase 5B)

This document details the RESTful backend endpoints and concurrency architecture implemented for Phase 5B: Bed Allocation, Room/Bed Reassignment, and Move-Out in the StayNest PG management platform (Bengaluru Main Branch).

---

## 🔐 Authentication & Access Control

- **Required Access:** Authenticated **Owner** account (`UserRole.OWNER`).
- **Authentication Method:** Secure HTTP-only SameSite cookie (`staynest_token`) or `Authorization: Bearer <token>` header.
- **Session Verification:** Checked against MySQL `users.token_version` and `is_active` status on every request.
- **Unauthenticated Error:** HTTP `401 Unauthorized` with code `AUTH_REQUIRED`.
- **Forbidden Error:** HTTP `403 Forbidden` with code `FORBIDDEN`.

---

## 📋 Endpoints Summary

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/assignments` | Allocate an available bed to an active member |
| `GET` | `/api/assignments/:assignmentId` | Retrieve full assignment details with member, room, and floor metadata |
| `POST` | `/api/assignments/:assignmentId/reassign` | Atomically transfer member to a different available bed |
| `POST` | `/api/assignments/:assignmentId/move-out` | Terminate active assignment and release bed back to `AVAILABLE` |

---

## 🛡️ Concurrency & Transaction Safety Architecture

To eliminate race conditions, double allocations, and database deadlocks, StayNest employs a **Two-Tier Defense Architecture**:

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
                                            Return: 409 BED_ALREADY_OCCUPIED
```

### Tier 1: Application-Level Pessimistic Row Locking (`FOR UPDATE`)
Every allocation, reassignment, and move-out is wrapped inside an interactive database transaction (`prisma.$transaction`).
- Target beds are explicitly locked with `SELECT ... FOR UPDATE` before inspecting or altering status.
- In multi-bed operations (Reassignment), bed IDs are locked in **deterministic ascending numeric order** (`ORDER BY id ASC`), completely preventing MySQL InnoDB cyclic wait deadlocks.

### Tier 2: Storage Engine Uniqueness Constraints (Stored Generated Columns)
Even if application logic were bypassed, the MySQL InnoDB engine guarantees absolute single-occupancy via stored generated columns and unique indexes in `bed_assignments`:
```sql
`active_bed_id` INTEGER GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `bed_id`, NULL)) STORED,
`active_member_id` INTEGER GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `member_id`, NULL)) STORED,
UNIQUE INDEX `uq_active_bed`(`active_bed_id`),
UNIQUE INDEX `uq_active_member`(`active_member_id`)
```
- Because MySQL permits multiple `NULL` entries in unique indexes, terminated assignments have `NULL` values and preserve history.
- An active assignment holds the non-null integer ID. Any competing active row triggers an immediate `Error 1062: Duplicate entry`, seamlessly mapped to `409 Conflict`.

---

## 1. Bed Allocation

### `POST /api/assignments`
Allocates an available bed to an active member and marks the bed as `OCCUPIED`.

#### Request Body
| Field | Type | Required | Description |
|---|---|---|---|
| `memberId` | `integer` | **Yes** | ID of the registered member |
| `bedId` | `integer` | **Yes** | ID of the target bed |
| `joiningDate` / `startDate` | `string` | **Yes** | Date in `YYYY-MM-DD` format |
| `agreedMonthlyRent` | `number` | **Yes** | Monthly agreed rent amount (> 0) |
| `securityDeposit` | `number` | No | Security deposit (default: `0.00`) |
| `rentDueDay` | `integer` | No | Day of month rent is due (1–31, default: `5`) |
| `notes` | `string` | No | Optional remarks or notes |

#### Sample Request Payload
```json
{
  "memberId": 1,
  "bedId": 1,
  "joiningDate": "2026-12-01",
  "agreedMonthlyRent": 7500,
  "securityDeposit": 15000,
  "rentDueDay": 5,
  "notes": "Allocated during admission"
}
```

#### Response: `201 Created`
```json
{
  "success": true,
  "message": "Bed allocated successfully",
  "data": {
    "assignment": {
      "id": 1,
      "status": "ACTIVE",
      "startDate": "2026-12-01",
      "endDate": null,
      "agreedMonthlyRent": 7500,
      "securityDeposit": 15000,
      "rentDueDay": 5,
      "notes": "Allocated during admission",
      "createdAt": "2026-11-24T17:04:21.000Z",
      "updatedAt": "2026-11-24T17:04:21.000Z",
      "member": {
        "id": 1,
        "fullName": "Aarav Sharma",
        "phone": "+919876543210",
        "email": "aarav.sharma@example.com",
        "status": "ACTIVE",
        "idProofType": "Aadhaar",
        "idProofNumberMasked": "XXXXXXXX9012",
        "emergencyContactName": "Sunil Sharma",
        "emergencyContactPhone": "+919876543211"
      },
      "bed": {
        "id": 1,
        "bedNumber": "A",
        "bedCode": "101-A",
        "status": "OCCUPIED"
      },
      "room": {
        "id": 1,
        "roomNumber": "101",
        "capacity": 4,
        "roomCategory": "Four-Sharing",
        "configuredMonthlyRent": 7500
      },
      "floor": {
        "id": 1,
        "floorNumber": 1,
        "name": "First Floor"
      }
    }
  },
  "timestamp": "2026-11-24T17:04:21.010Z"
}
```

#### Conflict & Validation Errors
- `409 Conflict` (`BED_ALREADY_OCCUPIED`): Bed is already occupied by an active member.
- `409 Conflict` (`MEMBER_ALREADY_ASSIGNED`): Member already has an active bed assignment.
- `400 Bad Request` (`MEMBER_INACTIVE`): Member status is `INACTIVE`.
- `400 Bad Request` (`INVALID_BED_STATUS`): Bed status is `MAINTENANCE` or unavailable.

---

## 2. Assignment Details

### `GET /api/assignments/:assignmentId`
Retrieves detailed metadata for a specific bed assignment.

#### Path Parameters
- `assignmentId` *(integer, positive)*: Database ID of the assignment.

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Assignment details retrieved successfully",
  "data": {
    "assignment": {
      "id": 1,
      "status": "ACTIVE",
      "startDate": "2026-12-01",
      "endDate": null,
      "agreedMonthlyRent": 7500,
      "securityDeposit": 15000,
      "rentDueDay": 5,
      "notes": "Allocated during admission",
      "createdAt": "2026-11-24T17:04:21.000Z",
      "updatedAt": "2026-11-24T17:04:21.000Z",
      "member": {
        "id": 1,
        "fullName": "Aarav Sharma",
        "phone": "+919876543210",
        "email": "aarav.sharma@example.com",
        "status": "ACTIVE",
        "idProofType": "Aadhaar",
        "idProofNumberMasked": "XXXXXXXX9012"
      },
      "bed": {
        "id": 1,
        "bedNumber": "A",
        "bedCode": "101-A",
        "status": "OCCUPIED"
      },
      "room": {
        "id": 1,
        "roomNumber": "101",
        "capacity": 4,
        "roomCategory": "Four-Sharing",
        "configuredMonthlyRent": 7500
      },
      "floor": {
        "id": 1,
        "floorNumber": 1,
        "name": "First Floor"
      }
    }
  },
  "timestamp": "2026-11-24T17:04:21.020Z"
}
```

---

## 3. Bed Reassignment

### `POST /api/assignments/:assignmentId/reassign`
Transfers a member from their current bed to a new available bed in a single atomic transaction:
1. Marks current assignment as `TERMINATED` with `endDate = effectiveDate`.
2. Marks previous bed as `AVAILABLE`.
3. Creates new `ACTIVE` assignment on the new bed with `startDate = effectiveDate`.
4. Marks new bed as `OCCUPIED`.

#### Request Body
| Field | Type | Required | Description |
|---|---|---|---|
| `newBedId` | `integer` | **Yes** | ID of the target available bed |
| `effectiveDate` / `reassignmentDate` | `string` | **Yes** | Effective transfer date (`YYYY-MM-DD`) |
| `newAgreedRent` | `number` | No | Optional new agreed monthly rent (defaults to previous rent) |
| `notes` | `string` | No | Optional transfer notes |

#### Sample Request Payload
```json
{
  "newBedId": 3,
  "effectiveDate": "2026-12-10",
  "notes": "Transferred to bed C upon request"
}
```

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Bed reassigned successfully",
  "data": {
    "previousAssignment": {
      "id": 1,
      "bedId": 1,
      "bedCode": "101-A",
      "status": "TERMINATED",
      "endDate": "2026-12-10"
    },
    "newAssignment": {
      "id": 2,
      "status": "ACTIVE",
      "startDate": "2026-12-10",
      "endDate": null,
      "agreedMonthlyRent": 7500,
      "bed": {
        "id": 3,
        "bedCode": "101-C",
        "status": "OCCUPIED"
      }
    }
  },
  "timestamp": "2026-11-24T17:04:21.030Z"
}
```

#### Conflict & Validation Errors
- `400 Bad Request` (`SAME_BED_REASSIGNMENT`): Attempting to reassign to the same bed.
- `400 Bad Request` (`ASSIGNMENT_NOT_ACTIVE`): Current assignment is already terminated.
- `409 Conflict` (`BED_ALREADY_OCCUPIED`): Target bed is already occupied.

---

## 4. Member Move-Out

### `POST /api/assignments/:assignmentId/move-out`
Processes tenant check-out and bed release in an atomic transaction:
1. Sets assignment `status = TERMINATED` and records `endDate = moveOutDate`.
2. Updates bed status to `AVAILABLE`.
3. Preserves member profile and all historical records.

#### Request Body
| Field | Type | Required | Description |
|---|---|---|---|
| `moveOutDate` / `endDate` | `string` | **Yes** | Check-out date (`YYYY-MM-DD`) |
| `notes` | `string` | No | Optional exit feedback or notes |

#### Sample Request Payload
```json
{
  "moveOutDate": "2026-12-31",
  "notes": "Completed internship and moved out"
}
```

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Member move-out processed successfully",
  "data": {
    "assignment": {
      "id": 2,
      "status": "TERMINATED",
      "startDate": "2026-12-10",
      "endDate": "2026-12-31",
      "notes": "Completed internship and moved out"
    },
    "freedBed": {
      "id": 3,
      "bedCode": "101-C",
      "status": "AVAILABLE"
    }
  },
  "timestamp": "2026-11-24T17:04:21.040Z"
}
```
