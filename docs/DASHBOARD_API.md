# StayNest – Dashboard Summary KPI API Specification

This document details the dynamic KPI summary endpoint implemented in Phase 4 for the owner dashboard (`GET /api/dashboard/summary`).

---

## 🔐 Authentication & Authorization

- **Endpoint:** `GET /api/dashboard/summary`
- **Method:** `GET`
- **Authentication:** Required (HTTP-only cookie `staynest_token` or `Bearer` token)
- **Required Role:** `UserRole.OWNER`
- **Access Control:** Centralized authentication and role middleware (`authenticate`, `requireRole(UserRole.OWNER)`).

---

## 📊 Dynamic KPI Computation & Business Rules

All figures are dynamically computed from live MySQL database records via Prisma aggregations. No inventory totals or financial values are hardcoded.

### 1. Inventory Formulas
- **Total Floors:** `COUNT(floors)` = 4
- **Total Rooms:** `COUNT(rooms)` = 36
- **Total Beds:** `COUNT(beds)` = 128
- **Occupied Beds:** `COUNT(beds WHERE status = 'OCCUPIED')` = 0 initially
- **Available Beds:** `COUNT(beds WHERE status = 'AVAILABLE')` = 128 initially
- **Occupancy Percentage:** `(occupiedBeds / totalBeds) * 100` = `0.0%` initially
- **Four-Sharing Rooms:** `COUNT(rooms WHERE capacity = 4)` = 20
- **Three-Sharing Rooms:** `COUNT(rooms WHERE capacity = 3)` = 16
- **Four-Sharing Beds:** `20 * 4` = 80
- **Three-Sharing Beds:** `16 * 3` = 48

### 2. Financial Formulas
- **Expected Monthly Rent:** `SUM(agreed_monthly_rent)` from `bed_assignments WHERE status = 'ACTIVE'`.
  - In initial state (0 active assignments), dynamically yields `₹0.00`.
- **Rent Collected:** `SUM(amount)` from completed `payments`.
  - In initial state (0 payment records), dynamically yields `₹0.00`.
- **Pending Rent:** `SUM(total_due - amount_paid)` from `rent_records WHERE status IN ('PENDING', 'PARTIALLY_PAID', 'OVERDUE')`.
  - In initial state (0 rent records), dynamically yields `₹0.00`.

### 3. Maintenance & Complaints
- **Open Complaints:** `COUNT(complaints WHERE status IN ('OPEN', 'IN_PROGRESS'))` = 0 initially.

---

## 📥 Sample API Response

### `GET /api/dashboard/summary`
#### Status: `200 OK`
```json
{
  "success": true,
  "message": "Dashboard summary retrieved successfully",
  "data": {
    "totalFloors": 4,
    "totalRooms": 36,
    "totalBeds": 128,
    "occupiedBeds": 0,
    "availableBeds": 128,
    "maintenanceBeds": 0,
    "occupancyPercentage": 0,
    "fourSharingRooms": 20,
    "threeSharingRooms": 16,
    "fourSharingBeds": 80,
    "threeSharingBeds": 48,
    "expectedMonthlyRent": 0,
    "rentCollected": 0,
    "pendingRent": 0,
    "openComplaints": 0,
    "inventory": {
      "totalFloors": 4,
      "totalRooms": 36,
      "totalBeds": 128,
      "occupiedBeds": 0,
      "availableBeds": 128,
      "maintenanceBeds": 0,
      "occupancyPercentage": 0,
      "fourSharingRooms": 20,
      "threeSharingRooms": 16,
      "fourSharingBeds": 80,
      "threeSharingBeds": 48
    },
    "financials": {
      "expectedMonthlyRent": 0,
      "rentCollected": 0,
      "pendingRent": 0
    },
    "complaints": {
      "openComplaints": 0
    }
  },
  "timestamp": "2026-11-24T16:34:54.510Z"
}
```

---

## ⚠️ Error Handling

| Scenario | HTTP Status | Error Code | Description |
|---|---|---|---|
| Unauthenticated request | `401 Unauthorized` | `AUTH_REQUIRED` | Missing or invalid auth cookie / token |
| Inactive account | `403 Forbidden` | `ACCOUNT_INACTIVE` | Account marked as inactive in database |
| Non-owner role | `403 Forbidden` | `FORBIDDEN` | Request performed by role other than OWNER |
| Database error | `500 Internal Server Error` | `INTERNAL_SERVER_ERROR` | Database connection error |
