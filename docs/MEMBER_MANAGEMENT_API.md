# StayNest – Member Management API Specification (Phase 5A)

This document provides complete technical specifications for the Phase 5A Member Registration and Management RESTful endpoints for the StayNest single-property PG management system (Bengaluru Main Branch).

---

## 🔐 Authentication & Access Control

- **Required Access:** Authenticated **Owner** account (`UserRole.OWNER`).
- **Authentication Method:** Secure HTTP-only SameSite cookie (`staynest_token`) or `Authorization: Bearer <token>` header.
- **Session Versioning:** Evaluates user active status and matching `token_version` in MySQL on every request.
- **Unauthenticated Error:** HTTP `401 Unauthorized` with code `AUTH_REQUIRED`.
- **Forbidden Role Error:** HTTP `403 Forbidden` with code `FORBIDDEN`.

---

## 📋 Endpoints Summary

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/members` | Register a new PG member (strictly no bed allocation in Phase 5A) |
| `GET` | `/api/members` | Paginated listing with search, filtering, and sorting |
| `GET` | `/api/members/:memberId` | Detailed member profile with assignment history and masked ID proof |
| `PATCH` | `/api/members/:memberId` | Update editable personal and emergency contact details |
| `PATCH` | `/api/members/:memberId/status` | Activate or deactivate member status (blocks deactivation if bed active) |

---

## 1. Member Registration

### `POST /api/members`
Registers a new member into the system with initial status `ACTIVE`. In accordance with Phase 5A scope isolation, registration creates only the member record and does **not** allocate a bed or modify bed inventory.

#### Request Headers
```http
Content-Type: application/json
Cookie: staynest_token=<jwt_cookie>
```

#### Request Body
| Field | Type | Required | Constraints | Description |
|---|---|---|---|---|
| `fullName` | `string` | **Yes** | 2–150 characters, trimmed | Full legal name of the member |
| `phone` | `string` | **Yes** | 10–20 characters | Valid 10-digit Indian mobile number (auto-normalized to `+91XXXXXXXXXX`) |
| `email` | `string` | No | Valid email format, max 191 chars | Email address (auto-normalized to lowercase) |
| `idProofType` | `string` | No | Enum: `Aadhaar`, `PAN`, `Passport`, `Driving License`, `Voter ID`, `Other` | Default: `Aadhaar` |
| `idProofNumber` | `string` | **Yes** | 4–50 characters, trimmed | Identification proof document number |
| `emergencyContactName` | `string` | **Yes** | 2–150 characters, trimmed | Name of emergency contact |
| `emergencyContactRelation` | `string` | **Yes** | 2–50 characters, trimmed | Relationship (e.g. `Father`, `Mother`, `Guardian`, `Sibling`) |
| `emergencyContactPhone` | `string` | **Yes** | 10–20 characters | 10-digit Indian mobile number (auto-normalized to `+91XXXXXXXXXX`) |

#### Sample Request Payload
```json
{
  "fullName": "Aarav Sharma",
  "phone": "9876543210",
  "email": "aarav.sharma@example.com",
  "idProofType": "Aadhaar",
  "idProofNumber": "123456789012",
  "emergencyContactName": "Sunil Sharma",
  "emergencyContactRelation": "Father",
  "emergencyContactPhone": "9876543211"
}
```

#### Response: `201 Created`
```json
{
  "success": true,
  "message": "Member registered successfully",
  "data": {
    "member": {
      "id": 1,
      "fullName": "Aarav Sharma",
      "phone": "+919876543210",
      "email": "aarav.sharma@example.com",
      "idProofType": "Aadhaar",
      "idProofNumberMasked": "XXXXXXXX9012",
      "emergencyContactName": "Sunil Sharma",
      "emergencyContactRelation": "Father",
      "emergencyContactPhone": "+919876543211",
      "status": "ACTIVE",
      "createdAt": "2026-11-24T16:48:17.310Z",
      "updatedAt": "2026-11-24T16:48:17.310Z",
      "currentAssignment": null
    }
  },
  "timestamp": "2026-11-24T16:48:17.311Z"
}
```

#### Validation & Conflict Errors
- Missing or invalid fields: `400 Bad Request` (`VALIDATION_ERROR`).
- Duplicate phone number: `409 Conflict` (`DUPLICATE_PHONE`).
- Duplicate email address: `409 Conflict` (`DUPLICATE_EMAIL`).

---

## 2. Member Listing

### `GET /api/members`
Returns a paginated list of members with search, filtering, and sorting.

#### Query Parameters
| Parameter | Type | Default | Description |
|---|---|---|---|
| `page` | `integer` | `1` | Page number (1-based) |
| `limit` | `integer` | `10` | Records per page (1 to 100) |
| `search` | `string` | - | Case-insensitive substring search matching `fullName` or `phone` |
| `status` | `string` | - | Filter by member status (`ACTIVE` or `INACTIVE`) |
| `floorNumber` | `integer` | - | Filter members currently assigned to a room on floor 1–4 |
| `roomId` | `integer` | - | Filter members currently assigned to room ID |
| `roomNumber` | `string` | - | Filter members currently assigned to room number (e.g. `101`) |
| `sortBy` | `string` | `createdAt` | Sort field: `name` or `createdAt` |
| `sortOrder` | `string` | `desc` | Sort direction: `asc` or `desc` |

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Members retrieved successfully",
  "data": {
    "total": 3,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "members": [
      {
        "id": 1,
        "fullName": "Aarav Sharma",
        "phone": "+919876543210",
        "email": "aarav.sharma@example.com",
        "status": "ACTIVE",
        "createdAt": "2026-11-24T16:48:17.310Z",
        "currentAssignment": null
      },
      {
        "id": 2,
        "fullName": "Rohan Varma",
        "phone": "+919876543220",
        "email": "rohan.varma@example.com",
        "status": "ACTIVE",
        "createdAt": "2026-11-24T16:48:17.360Z",
        "currentAssignment": null
      }
    ]
  },
  "timestamp": "2026-11-24T16:48:17.400Z"
}
```
*Note: In compliance with data privacy standards, ID proof numbers are completely excluded from list responses.*

---

## 3. Member Profile

### `GET /api/members/:memberId`
Returns complete profile details for a single member, their current active room and bed assignment (if one exists), and their assignment history.

#### Path Parameters
- `memberId` *(integer, positive)*: Database ID of the member.

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Member profile retrieved successfully",
  "data": {
    "member": {
      "id": 1,
      "fullName": "Aarav Sharma",
      "phone": "+919876543210",
      "email": "aarav.sharma@example.com",
      "idProofType": "Aadhaar",
      "idProofNumberMasked": "XXXXXXXX9012",
      "emergencyContactName": "Sunil Sharma",
      "emergencyContactRelation": "Father",
      "emergencyContactPhone": "+919876543211",
      "status": "ACTIVE",
      "createdAt": "2026-11-24T16:48:17.310Z",
      "updatedAt": "2026-11-24T16:48:17.310Z",
      "currentAssignment": null,
      "assignmentHistory": []
    }
  },
  "timestamp": "2026-11-24T16:48:17.410Z"
}
```

#### Errors:
- Invalid format or non-numeric ID: `404 Not Found` (`RESOURCE_NOT_FOUND`).
- Non-existent member ID: `404 Not Found` (`MEMBER_NOT_FOUND`).

---

## 4. Member Profile Update

### `PATCH /api/members/:memberId`
Allows updating editable personal and emergency contact fields. Does **not** allow modifying internal IDs, bed assignments, or financial records.

#### Path Parameters
- `memberId` *(integer, positive)*: Database ID of the member.

#### Request Body (at least one field required)
```json
{
  "fullName": "Aarav S. Sharma",
  "emergencyContactRelation": "Guardian"
}
```

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Member updated successfully",
  "data": {
    "member": {
      "id": 1,
      "fullName": "Aarav S. Sharma",
      "phone": "+919876543210",
      "email": "aarav.sharma@example.com",
      "idProofType": "Aadhaar",
      "idProofNumberMasked": "XXXXXXXX9012",
      "emergencyContactName": "Sunil Sharma",
      "emergencyContactRelation": "Guardian",
      "emergencyContactPhone": "+919876543211",
      "status": "ACTIVE",
      "createdAt": "2026-11-24T16:48:17.310Z",
      "updatedAt": "2026-11-24T16:48:17.440Z",
      "currentAssignment": null
    }
  },
  "timestamp": "2026-11-24T16:48:17.441Z"
}
```

---

## 5. Member Status Update

### `PATCH /api/members/:memberId/status`
Toggles member status between `ACTIVE` and `INACTIVE`.

#### Business Protection Rule:
- A member who currently occupies a bed (`status = ACTIVE` assignment) **cannot** be deactivated directly. Attempting to deactivate an assigned member returns `400 Bad Request` with error code `ACTIVE_ASSIGNMENT_EXISTS`. The bed assignment must be terminated or reassigned first (in Phase 5B).

#### Request Body
```json
{
  "status": "INACTIVE"
}
```

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Member status updated to INACTIVE successfully",
  "data": {
    "member": {
      "id": 1,
      "fullName": "Aarav S. Sharma",
      "status": "INACTIVE"
    }
  },
  "timestamp": "2026-11-24T16:48:17.450Z"
}
```
