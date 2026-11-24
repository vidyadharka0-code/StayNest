# StayNest – Product Requirements Document (PRD)

**Product Name:** StayNest  
**Version:** 1.0 (Production Specification)  
**System Classification:** Single-Property PG Operations Management System  
**Target Market/Location:** Bengaluru, Karnataka, India  
**Target Property:** Single PG Facility (4 Floors, 36 Rooms, 128 Beds)  
**Document Status:** Confirmed Architectural Baseline  

---

## 1. Executive Summary & Product Scope

### 1.1 Product Vision
StayNest is a purpose-built, web-based property operations and room management system engineered specifically for **ONE single Paying Guest (PG) facility in Bengaluru**. It replaces fragmented physical registers, disconnected spreadsheets, and unstructured WhatsApp communication with a unified, real-time management dashboard.

### 1.2 Strict Scope Boundaries (What StayNest Is and Is NOT)
* **In Scope:**
  * Complete operational lifecycle management for **one single PG facility**.
  * Real-time floor, room, and individual bed status tracking (128 beds across 36 rooms).
  * Member (tenant) onboarding, bed allocation, and move-out tracking while maintaining a permanent historical audit trail.
  * Monthly billing, individually agreed rent tracking, payment logging, and pending balance calculations.
  * Internal tenant complaint ticketing and resolution tracking.
  * Centralized announcement broadcasting for PG residents.
  * Operational notification alerts for the owner/manager.
* **Out of Scope (Strictly Prohibited):**
  * **Not a PG Discovery Marketplace:** No public listings, guest search engines, room comparison tools, or prospective tenant lead generation.
  * **No Multi-PG Management / SaaS Multi-Tenancy:** No platform management, multi-organization tenant isolation layers, or multi-property portfolios.
  * **No Platform Subscriptions:** No billing modules for PG owners paying software subscription fees.
  * **No Self-Serve Stranger Bookings:** Prospective tenants cannot browse or self-book beds online; bed assignments are strictly executed by the PG owner/manager.

---

## 2. Target Persona & Operational Workflow

### 2.1 Primary User: The PG Owner / Property Manager
* **Profile:** Individual operating a 128-bed PG in Bengaluru. Manages day-to-day admissions, rent collection, facility upkeep, and tenant satisfaction.
* **Pain Points Addressed:**
  * Accidental double-booking of beds during rapid check-ins.
  * Difficulty tracking individual tenant rent variations and security deposit balances.
  * Inability to see immediate occupancy and cash flow metrics at a glance.
  * Untracked maintenance issues resulting in tenant dissatisfaction.
  * Loss of historical records when tenants vacate beds.

---

## 3. Confirmed PG Facility Configuration

The physical architecture of the property is strictly fixed as follows:

| Parameter | Specifications |
| :--- | :--- |
| **Total Floors** | 4 Floors (Floor 1, Floor 2, Floor 3, Floor 4) |
| **Rooms Per Floor** | 9 Rooms per floor (Total 36 Rooms) |
| **Four-Sharing Rooms** | Rooms 1 to 5 on every floor (20 rooms total across the PG) |
| **Three-Sharing Rooms** | Rooms 6 to 9 on every floor (16 rooms total across the PG) |
| **Four-Sharing Beds** | 4 beds per room × 20 rooms = **80 beds** |
| **Three-Sharing Beds** | 3 beds per room × 16 rooms = **48 beds** |
| **Total Property Capacity**| **36 Rooms, 128 Beds** |
| **Room Numbering Scheme**| Floor 1: `101`–`109`<br>Floor 2: `201`–`209`<br>Floor 3: `301`–`309`<br>Floor 4: `401`–`409` |
| **Default Category Rent** | Four-Sharing: **₹7,500** per member/month<br>Three-Sharing: **₹8,000** per member/month |
| **Maximum Monthly Revenue Potential** | (80 beds × ₹7,500) + (48 beds × ₹8,000) = ₹6,00,000 + ₹3,84,000 = **₹9,84,000 / month** |

### Detailed Floor Matrix

```
Floor 4: [401 (4s)] [402 (4s)] [403 (4s)] [404 (4s)] [405 (4s)] | [406 (3s)] [407 (3s)] [408 (3s)] [409 (3s)] -> 32 Beds
Floor 3: [301 (4s)] [302 (4s)] [303 (4s)] [304 (4s)] [305 (4s)] | [306 (3s)] [307 (3s)] [308 (3s)] [309 (3s)] -> 32 Beds
Floor 2: [201 (4s)] [202 (4s)] [203 (4s)] [204 (4s)] [205 (4s)] | [206 (3s)] [207 (3s)] [208 (3s)] [209 (3s)] -> 32 Beds
Floor 1: [101 (4s)] [102 (4s)] [103 (4s)] [104 (4s)] [105 (4s)] | [106 (3s)] [107 (3s)] [108 (3s)] [109 (3s)] -> 32 Beds
Total: 36 Rooms, 128 Beds
```

---

## 4. Core Functional Modules

### 4.1 Floor & Room Management Dashboard
* **Floor Tabs:** 4 primary navigation tabs (`Floor 1`, `Floor 2`, `Floor 3`, `Floor 4`) with live floor occupancy badges (e.g., `Floor 1: 28/32 Occupied`).
* **Room Cards:** 9 room cards per floor displaying:
  * Room number and category label (e.g., `Room 101 · 4-Sharing`).
  * Per-member default rent tag (e.g., `₹7,500/mo`).
  * Live room occupancy counter (e.g., `3/4 Beds Occupied`).
  * Interactive 3D isometric bed grid representing each physical bed.
* **Bed Visualization Requirements:**
  * Must use **lightweight, reusable 3D isometric bed artwork** rendered via SVG or CSS isometric projection.
  * **Strictly Prohibited:** Heavy 3D assets, Three.js, React Three Fiber, WebGL, or `.glb`/`.gltf` binary models.
  * Dynamic status indicator: **Green for AVAILABLE**, **Red for OCCUPIED**.
  * Fully accessible with screen-reader labels and keyboard navigation.

### 4.2 Member Registration & Bed Assignment Lifecycle
* **Assignment Workflow (Available Bed):**
  1. Owner clicks an Available (Green) bed.
  2. Dialog/Drawer opens pre-filled with Floor, Room Number, Bed Code, and Default Rent.
  3. Form collects: Member Full Name, Mobile Number, Email, Govt ID (Aadhaar), Emergency Contact (Name, Relation, Phone), Joining Date, Security Deposit Collected, Agreed Monthly Rent, and Due Date of Month.
  4. On confirmation, an ACID database transaction locks the bed, creates the member and assignment records, and flips the bed status to `OCCUPIED`.
* **Inspection Workflow (Occupied Bed):**
  1. Owner clicks an Occupied (Red) bed.
  2. Drawer displays current occupant's name, phone, joining date, agreed rent, current month billing status, and emergency contact.
  3. Action links to view complete member profile, log payment, or initiate move-out.
* **Vacate / Move-Out Workflow:**
  * Historical assignment records are **never deleted**. The active assignment is stamped with an `end_date` and marked `TERMINATED`.
  * The bed status returns to `AVAILABLE`.

### 4.3 Billing, Rent & Payment Management
* **Individually Agreed Rent:** While room types have standard rates (₹7,500 and ₹8,000), each tenant's assignment preserves their specific agreed monthly rent (accommodating negotiated rates or promotional discounts).
* **Monthly Rent Generation:** Automated generation of `rent_records` for active tenants for each billing period (e.g., `2026-11`).
* **Idempotency Rule:** Strict unique constraint prevents generating duplicate rent records for the same member within the same billing period.
* **Payment Recording:** Supports partial and full payments across cash, UPI, and bank transfers, with transaction reference tracking and full audit trails.

### 4.4 Complaints & Facility Maintenance
* Members and owners can submit tickets categorized by electrical, plumbing, Wi-Fi, cleaning, or other issues.
* Ticket status workflow: `OPEN` -> `IN_PROGRESS` -> `RESOLVED` -> `CLOSED`.
* Timestamped update log on every status change or comment.

### 4.5 Announcements & Operational Notifications
* PG-wide broadcasts (e.g., maintenance schedules, festival celebrations, gate timing reminders).
* System notifications for payment due dates, overdue notices, and new complaints.

---

## 5. Owner Dashboard Dynamic Metrics

The dashboard must dynamically calculate and display nine core operational metrics:

1. **Total Rooms:** Always equals 36 (fixed property baseline).
2. **Total Beds:** Always equals 128 (fixed property baseline).
3. **Occupied Beds:** Real-time count of beds with `status = 'OCCUPIED'`.
4. **Available Beds:** Real-time count of beds with `status = 'AVAILABLE'`.
5. **Occupancy Percentage:** Calculated as `(Occupied Beds / Total Beds) * 100`.
6. **Expected Monthly Rent:** Sum of agreed monthly rents for all active bed assignments in the current cycle.
7. **Rent Collected:** Total sum of payments recorded for the current monthly cycle.
8. **Pending Rent:** `Expected Monthly Rent - Rent Collected`.
9. **Open Complaints:** Count of tickets in `OPEN` or `IN_PROGRESS` status.

---

## 6. Non-Functional Requirements

* **Performance:** Server-side rendered dashboard components with sub-50ms query execution times on MySQL indexes.
* **Concurrency & Safety:** All bed status transitions and assignment creations must occur inside serialized transactions (`SELECT ... FOR UPDATE` or Prisma `$transaction`) to eliminate double-booking race conditions.
* **Auditability:** Soft-deletions and state transitions only; zero data loss on financial and tenant assignment records.
* **Device Responsiveness:** Fully usable across desktop management workstations, tablets, and mobile smartphones.
* **Zero Sample Data in Production:** All dashboard metrics, room views, and bed states must derive from live database records.
