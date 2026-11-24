# StayNest – Floor, Room & Bed Management API Specification

This document details the RESTful backend endpoints implemented for Phase 4: Floor, Room, and Bed Management in the StayNest PG management platform (Bengaluru Main Branch).

---

## 🔐 Authentication & Authorization

All endpoints in this specification require an authenticated **Owner** account (`UserRole.OWNER`).
- **Authentication Method:** Secure HTTP-only SameSite cookie (`staynest_token`) containing a signed HS256 JWT, or `Authorization: Bearer <token>` header.
- **Session Validation:** Evaluates active user status and matching `token_version` on every request.
- **Unauthenticated Error:** HTTP `401 Unauthorized` with code `AUTH_REQUIRED`.
- **Unauthorized Role Error:** HTTP `403 Forbidden` with code `FORBIDDEN`.

---

## 📋 Endpoints Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/floors` | List all 4 floors with aggregated room & bed occupancy statistics |
| `GET` | `/api/floors/:floorId/rooms` | List all 9 rooms for a specific floor with sharing details |
| `GET` | `/api/rooms/:roomId` | Full room details including all individual beds and active occupant data |
| `GET` | `/api/rooms/:roomId/beds` | List individual beds in a room with current occupant information |
| `GET` | `/api/beds/:bedId` | Detailed bed profile including room, floor, and current occupant details |

---

## 1. Floor APIs

### `GET /api/floors`
Returns all 4 configured floors in ascending order (`floorNumber` 1 to 4) along with real-time room and bed capacity summaries.

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Floors retrieved successfully",
  "data": {
    "floors": [
      {
        "id": 1,
        "floorNumber": 1,
        "name": "First Floor",
        "totalRooms": 9,
        "totalBeds": 32,
        "availableBeds": 32,
        "occupiedBeds": 0,
        "occupancyPercentage": 0
      },
      {
        "id": 2,
        "floorNumber": 2,
        "name": "Second Floor",
        "totalRooms": 9,
        "totalBeds": 32,
        "availableBeds": 32,
        "occupiedBeds": 0,
        "occupancyPercentage": 0
      },
      {
        "id": 3,
        "floorNumber": 3,
        "name": "Third Floor",
        "totalRooms": 9,
        "totalBeds": 32,
        "availableBeds": 32,
        "occupiedBeds": 0,
        "occupancyPercentage": 0
      },
      {
        "id": 4,
        "floorNumber": 4,
        "name": "Fourth Floor",
        "totalRooms": 9,
        "totalBeds": 32,
        "availableBeds": 32,
        "occupiedBeds": 0,
        "occupancyPercentage": 0
      }
    ]
  },
  "timestamp": "2026-11-24T16:34:54.000Z"
}
```

---

### `GET /api/floors/:floorId/rooms`
Returns all 9 rooms belonging to the requested floor, including room category, sharing capacity, configured monthly rent, and real-time bed availability.

#### Path Parameters:
- `floorId` *(integer, positive)*: Database ID of the floor (1 to 4).

#### Validation & Errors:
- Invalid or non-numeric ID returns `404 Not Found` (`RESOURCE_NOT_FOUND`).
- Non-existent floor ID returns `404 Not Found` (`FLOOR_NOT_FOUND`).

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Floor rooms retrieved successfully",
  "data": {
    "floor": {
      "id": 1,
      "floorNumber": 1,
      "name": "First Floor"
    },
    "totalRooms": 9,
    "rooms": [
      {
        "id": 1,
        "roomNumber": "101",
        "floorId": 1,
        "floorNumber": 1,
        "roomTypeId": 1,
        "roomCategory": "Four-Sharing",
        "sharingCapacity": 4,
        "configuredMonthlyRent": 7500,
        "totalBeds": 4,
        "availableBeds": 4,
        "occupiedBeds": 0,
        "occupancyPercentage": 0
      },
      {
        "id": 6,
        "roomNumber": "106",
        "floorId": 1,
        "floorNumber": 1,
        "roomTypeId": 2,
        "roomCategory": "Three-Sharing",
        "sharingCapacity": 3,
        "configuredMonthlyRent": 8000,
        "totalBeds": 3,
        "availableBeds": 3,
        "occupiedBeds": 0,
        "occupancyPercentage": 0
      }
    ]
  },
  "timestamp": "2026-11-24T16:34:54.000Z"
}
```

---

## 2. Room APIs

### `GET /api/rooms/:roomId`
Returns detailed metadata for a single room, its floor, its room type specification, and complete status for each of its individual beds.

#### Path Parameters:
- `roomId` *(integer, positive)*: Database ID of the room (1 to 36).

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Room details retrieved successfully",
  "data": {
    "room": {
      "id": 1,
      "roomNumber": "101",
      "floor": {
        "id": 1,
        "floorNumber": 1,
        "name": "First Floor"
      },
      "roomType": {
        "id": 1,
        "name": "Four-Sharing",
        "sharingType": 4,
        "defaultMonthlyRent": 7500
      },
      "capacity": 4,
      "configuredMonthlyRent": 7500,
      "totalBeds": 4,
      "availableBeds": 4,
      "occupiedBeds": 0,
      "occupancyPercentage": 0,
      "beds": [
        {
          "id": 1,
          "bedNumber": "A",
          "bedCode": "101-A",
          "status": "AVAILABLE",
          "currentOccupant": null
        },
        {
          "id": 2,
          "bedNumber": "B",
          "bedCode": "101-B",
          "status": "AVAILABLE",
          "currentOccupant": null
        },
        {
          "id": 3,
          "bedNumber": "C",
          "bedCode": "101-C",
          "status": "AVAILABLE",
          "currentOccupant": null
        },
        {
          "id": 4,
          "bedNumber": "D",
          "bedCode": "101-D",
          "status": "AVAILABLE",
          "currentOccupant": null
        }
      ]
    }
  },
  "timestamp": "2026-11-24T16:34:54.000Z"
}
```

---

### `GET /api/rooms/:roomId/beds`
Returns the listing of individual beds for a room, along with minimal non-sensitive occupant information if an active assignment exists.

#### Path Parameters:
- `roomId` *(integer, positive)*: Database ID of the room.

#### Response: `200 OK`
```json
{
  "success": true,
  "message": "Room beds retrieved successfully",
  "data": {
    "roomId": 6,
    "roomNumber": "106",
    "floorNumber": 1,
    "totalBeds": 3,
    "beds": [
      {
        "id": 21,
        "bedNumber": "A",
        "bedCode": "106-A",
        "status": "AVAILABLE",
        "roomId": 6,
        "roomNumber": "106",
        "floorNumber": 1,
        "currentOccupant": null
      },
      {
        "id": 22,
        "bedNumber": "B",
        "bedCode": "106-B",
        "status": "AVAILABLE",
        "roomId": 6,
        "roomNumber": "106",
        "floorNumber": 1,
        "currentOccupant": null
      },
      {
        "id": 23,
        "bedNumber": "C",
        "bedCode": "106-C",
        "status": "AVAILABLE",
        "roomId": 6,
        "roomNumber": "106",
        "floorNumber": 1,
        "currentOccupant": null
      }
    ]
  },
  "timestamp": "2026-11-24T16:34:54.000Z"
}
```

---

## 3. Bed APIs

### `GET /api/beds/:bedId`
Returns full profile details for a single bed, including its parent room, floor location, and current occupant if occupied.

#### Path Parameters:
- `bedId` *(integer, positive)*: Database ID of the bed (1 to 128).

#### Validation & Errors:
- Invalid or non-numeric ID returns `404 Not Found` (`RESOURCE_NOT_FOUND`).
- Non-existent bed ID returns `404 Not Found` (`BED_NOT_FOUND`).

#### Response: `200 OK` (Available Bed)
```json
{
  "success": true,
  "message": "Bed details retrieved successfully",
  "data": {
    "bed": {
      "id": 1,
      "bedNumber": "A",
      "bedCode": "101-A",
      "status": "AVAILABLE",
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
      },
      "currentOccupant": null
    }
  },
  "timestamp": "2026-11-24T16:34:54.000Z"
}
```

#### Response: `200 OK` (Occupied Bed Example)
When a bed is assigned to an active member in Phase 5:
```json
{
  "success": true,
  "message": "Bed details retrieved successfully",
  "data": {
    "bed": {
      "id": 1,
      "bedNumber": "A",
      "bedCode": "101-A",
      "status": "OCCUPIED",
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
      },
      "currentOccupant": {
        "memberId": 12,
        "fullName": "Rahul Sharma",
        "phone": "+919876543210",
        "joiningDate": "2026-12-01",
        "agreedMonthlyRent": 7500,
        "securityDeposit": 15000,
        "rentDueDay": 5,
        "assignmentStatus": "ACTIVE",
        "assignmentId": 45
      }
    }
  },
  "timestamp": "2026-11-24T16:34:54.000Z"
}
```
*Note: Sensitive personal records (Aadhaar number, ID proofs, emergency contact details) are never exposed through bed management endpoints.*
