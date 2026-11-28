# StayNest – Single-PG Management System Specification

StayNest is a high-performance, purpose-built operations and room management system engineered specifically for **ONE PG property in Bengaluru, Karnataka**.

---

## 🏢 Confirmed Facility Configuration

* **Property Location:** Bengaluru, Karnataka, India
* **Total Floors:** 4 Floors (Floor 1, Floor 2, Floor 3, Floor 4)
* **Rooms Per Floor:** 9 Rooms per floor
  * **Rooms 1–5:** Four-Sharing (4 beds per room)
  * **Rooms 6–9:** Three-Sharing (3 beds per room)
* **Total Rooms:** 36 Rooms (20 Four-sharing, 16 Three-sharing)
* **Total Beds:** 128 Beds (80 Four-sharing, 48 Three-sharing)
* **Default Category Pricing:**
  * Four-Sharing: **₹7,500** per member per month
  * Three-Sharing: **₹8,000** per member per month
* **Full-Occupancy Revenue Potential:** **₹9,84,000 / month**
* **Room Numbering Scheme:**
  * Floor 1: `101`–`109`
  * Floor 2: `201`–`209`
  * Floor 3: `301`–`309`
  * Floor 4: `401`–`409`

---

## 📚 Complete Technical Documentation Deliverables

1. [PRD.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/PRD.md): Product Requirements Document covering scope, user persona, business rules, and core functional modules.
2. [DATABASE_DESIGN.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/DATABASE_DESIGN.md): Comprehensive MySQL 8.0 schema design, entity relationship diagrams (ERD), constraints, indexes, and active assignment uniqueness rules.
3. [PRISMA_SCHEMA_DESIGN.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/PRISMA_SCHEMA_DESIGN.md): Complete proposed `schema.prisma` with 14 models, 11 enums, transaction concurrency safety, and Zod validation schemas.
4. [ROOM_MANAGEMENT_UI_SPECIFICATION.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/ROOM_MANAGEMENT_UI_SPECIFICATION.md): UI/UX specification for the owner dashboard, floor navigation tabs, room cards, and reusable 3D isometric SVG bed artwork (Green for Available, Red for Occupied).
5. [FLOOR_AND_ROOM_CONFIGURATION.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/FLOOR_AND_ROOM_CONFIGURATION.md): Complete room and bed inventory with full enumeration of all 36 rooms and 128 beds (`101-A` through `409-C`).
6. [SEED_DATA_PLAN.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/SEED_DATA_PLAN.md): Safe, idempotent Prisma database seed plan with zero mock occupants, members, or payments, initializing all 128 beds as `AVAILABLE`.
7. [TECHNICAL_ARCHITECTURE.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/TECHNICAL_ARCHITECTURE.md): System architecture, technology stack, dynamic dashboard metrics calculation formulas, concurrency safety, and future considerations.
8. [docs/ROOM_MANAGEMENT_API.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/ROOM_MANAGEMENT_API.md): Phase 4 RESTful API documentation for Floor, Room, and Bed management endpoints.
9. [docs/DASHBOARD_API.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/DASHBOARD_API.md): Phase 4 KPI summary API documentation with real-time Prisma aggregations.
10. [docs/MEMBER_MANAGEMENT_API.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/MEMBER_MANAGEMENT_API.md): Phase 5A RESTful API documentation for Member Registration and Management.
11. [docs/BED_ALLOCATION_API.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/BED_ALLOCATION_API.md): Phase 5B RESTful API documentation for Bed Allocation, Reassignment, Move-Out, and Concurrency Architecture.
12. [docs/RENT_MANAGEMENT_API.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/RENT_MANAGEMENT_API.md): Phase 6A RESTful API documentation for Monthly Rent Generation, Record Retrieval, Filters, and Overdue Automation.
13. [docs/PAYMENT_MANAGEMENT_API.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PAYMENT_MANAGEMENT_API.md): Phase 6B RESTful API documentation for Payment Recording, Partial Payments, Idempotency, Reversals, and PDF Receipts.
14. [docs/PHASE_7A_FRONTEND_FOUNDATION.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7A_FRONTEND_FOUNDATION.md): Phase 7A Frontend Foundation, Architecture, Auth State Management, Route Guards, and Axios HTTP Client.
15. [docs/PHASE_7B_FLOOR_ROOM_BED_MANAGEMENT.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7B_FLOOR_ROOM_BED_MANAGEMENT.md): Phase 7B Floor, Room & Bed Management UI, 3D Isometric Bed SVG Vector Matrix, Allocation Modal & Move-Out Workflow.
16. [docs/PHASE_7C_MEMBER_MANAGEMENT_UI.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7C_MEMBER_MANAGEMENT_UI.md): Phase 7C Member Management UI, Member Directory, Registration, Profile & Bed History, Status Guard, and Filter Matrix.
17. [docs/PHASE_7C_1_SECURITY_FINANCIAL_BROWSER_AUDIT.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7C_1_SECURITY_FINANCIAL_BROWSER_AUDIT.md): Phase 7C.1 KYC Security, Financial Accuracy & Browser End-to-End Verification Audit Report.
18. [docs/PHASE_7C_1_FINAL_VERIFICATION.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7C_1_FINAL_VERIFICATION.md): Phase 7C.1 Final Verification & Regression Reconciliation Report.
19. [docs/PHASE_7D_RENT_MANAGEMENT_UI.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7D_RENT_MANAGEMENT_UI.md): Phase 7D Rent Management UI, Dashboard, Records Table, Rent Generation, Payment Integration, and Browser Verification Report.
20. [docs/PHASE_7D_FINAL_VERIFICATION.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7D_FINAL_VERIFICATION.md): Phase 7D Final Audit, Test Count Reconciliation & Financial UI Verification Report.
21. [docs/PHASE_7E_IMPLEMENTATION_REPORT.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7E_IMPLEMENTATION_REPORT.md): Phase 7E Payment Collection Management UI, Payments Center, Reversal Management, and Browser Verification Report.
22. [docs/PHASE_7F_IMPLEMENTATION_REPORT.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7F_IMPLEMENTATION_REPORT.md): Phase 7F Complaints & Maintenance Management UI, Lifecycle Tracking, Investigation Audits, and Browser Verification Report.
23. [docs/PHASE_7G_IMPLEMENTATION_REPORT.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7G_IMPLEMENTATION_REPORT.md): Phase 7G Announcements & Notifications Management UI, Real-Time Community Broadcasts, Notification Center, and Browser Verification Report.
24. [docs/PHASE_7G_FINAL_AUDIT.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7G_FINAL_AUDIT.md): Phase 7G Independent Audit & Data Preservation Verification Report.
25. [docs/PHASE_7G1_IMPLEMENTATION_REPORT.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7G1_IMPLEMENTATION_REPORT.md): Phase 7G.1 Announcement Integrity & Audit-History Remediation Report.
26. [docs/PHASE_7G1_FINAL_AUDIT.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7G1_FINAL_AUDIT.md): Phase 7G.1 Final Independent Read-Only Audit Report.
27. [docs/PHASE_7H_RESIDENT_DASHBOARD_IMPLEMENTATION_REPORT.md](file:///c:/Users/vidya/Downloads/pg%20management%20system/docs/PHASE_7H_RESIDENT_DASHBOARD_IMPLEMENTATION_REPORT.md): Phase 7H Resident Dashboard & Self-Service Portal Implementation Report.

---

## 🛠️ Verification & Test Commands

* **Database Verification:** `npm run db:verify`
* **Authentication Security Tests:** `npm run test:auth`
* **Phase 4 Room & Bed API Tests:** `npm run test:phase4`
* **Phase 5A Member Management Tests:** `npm run test:phase5a`
* **Phase 5B Bed Allocation Tests:** `npm run test:phase5b`
* **Phase 6A Monthly Rent Management Tests:** `npm run test:phase6a`
* **Phase 6B Payment Management Tests:** `npm run test:phase6b`
* **Phase 7A Frontend & Auth Tests:** `npm run test:phase7a`
* **Phase 7B Floor, Room & Bed UI Tests:** `npm run test:phase7b`
* **Phase 7C Member Management UI Tests:** `npm run test:phase7c`
* **Phase 7D Rent Management UI Tests:** `npm run test:phase7d`
* **Phase 7D Browser E2E Automation Audit (Edge):** `npm run test:phase7d:browser`
* **Phase 7E Payment Collection UI Tests:** `npm run test:phase7e`
* **Phase 7E Browser E2E Automation Audit (Edge):** `npm run test:phase7e:browser`
* **Phase 7F Complaints & Maintenance UI Tests:** `npm run test:phase7f`
* **Phase 7F Browser E2E Automation Audit (Edge):** `npm run test:phase7f:browser`
* **Phase 7G Announcements & Notifications UI Tests:** `npm run test:phase7g`
* **Phase 7G Browser E2E Automation Audit (Edge):** `npm run test:phase7g:browser`
* **Phase 7G.1 Announcement Integrity & Audit-History Remediation Tests:** `npm run test:phase7g1`
* **Phase 7H Resident Dashboard API & Unit Tests:** `npm run test:phase7h`
* **Phase 7H Browser E2E Automation Audit (Edge):** `npm run test:phase7h:browser`
* **Phase 7F.1 Test Database Verification:** `npm run test:db:verify`
* **Phase 7C.1 KYC Privacy & Immutability Audit:** `npm run test:audit:kyc`
* **Phase 7C.1 Financial Accuracy & Reversal Audit:** `npm run test:audit:financial`
* **Phase 7C.1 Partially Paid & Overdue Rent Audit:** `npm run test:audit:overdue`
* **Phase 7C.1 Browser E2E Automation Audit (Edge):** `npm run test:audit:browser`
* **Combined Phase 7C.1 Audit Suite:** `npm run test:audit`
* **Full Regression Suite:** `npm run test:all`
* **Frontend Development Server:** `npm run frontend:dev`
* **Frontend Production Build:** `npm run frontend:build`
* **TypeScript Build:** `npm run build`
