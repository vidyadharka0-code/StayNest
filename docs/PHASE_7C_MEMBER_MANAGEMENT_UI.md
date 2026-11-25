# StayNest – Phase 7C: Member Management UI

## 1. Architectural Overview

StayNest is an enterprise single-property PG management system for one property in Bengaluru, Karnataka. **Phase 7C** builds upon the Phase 7A frontend foundation and Phase 7B inventory management system to deliver a complete, responsive, type-safe, and production-quality **Member Management UI** for the PG owner.

The interface empowers the owner to:
1. **Browse Member Directory (`/members`)**: View all registered PG members with summary KPI counters, real-time debounced search (by name, phone, email, or member ID), and dynamic tab filters (`ALL`, `ACTIVE`, `INACTIVE`, `ASSIGNED`, `UNASSIGNED`).
2. **Register New Members (`/members/new`)**: Full onboarding flow capturing personal details, KYC identification proofs (AADHAAR, PAN, PASSPORT, VOTER_ID, DRIVING_LICENSE) with document number masking, and emergency contacts. Members are created in `ACTIVE` state without automatic bed allocation.
3. **Inspect Complete Member Profiles (`/members/:memberId`)**: In-depth member ledger and profile view displaying personal details, emergency contact, masked KYC proof, active bed occupancy (with direct navigation link to `/rooms/:roomId`), historical bed assignments (with move-in and move-out timestamps), and the member's financial transaction ledger.
4. **Edit Member Information (`/members/:memberId/edit`)**: Pre-populated editing interface allowing owners to update contact details, address, and emergency contact information with real-time field validation.
5. **Manage Member Status (`ACTIVE` / `INACTIVE`)**: Confirmation dialog enforcing strict backend validation—preventing deactivation if an active bed assignment exists (`ACTIVE_ASSIGNMENT_EXISTS`) and directing the owner to process move-out first.
6. **Integrate with Property Inventory**: Seamless bi-directional navigation between member profiles and floor/room inventory views (`/floors`, `/rooms/:roomId`).

All operational data is dynamically retrieved and mutated through the existing backend Express APIs (`/api/members`, `/api/assignments`, `/api/rooms`, `/api/beds`) backed by MySQL 8.0 and Prisma ORM.

---

## 2. Component Hierarchy & File Structure

```
frontend/src/
├── components/
│   ├── members/
│   │   ├── MemberStatusBadge.tsx    # MemberStatusBadge (Active/Inactive) & OccupancyBadge (Staying/Not Assigned)
│   │   ├── MemberSearch.tsx         # Accessible search input with clear trigger
│   │   ├── MemberFilters.tsx        # Filter tabs with dynamic count badges (All, Active, Inactive, Staying, Not Assigned)
│   │   ├── MemberStatusDialog.tsx   # Modal confirmation for status toggle with active assignment guard
│   │   ├── MemberTable.tsx          # Responsive desktop table and mobile card view with pagination
│   │   └── MemberForm.tsx           # Reusable form component for registration and editing
│   ├── inventory/                   # Phase 7B inventory components
│   └── common/
│       ├── ErrorState.tsx           # Reusable error banner with retry trigger
│       ├── EmptyState.tsx           # Reusable empty data placeholder
│       └── LoadingSpinner.tsx       # Accessible spinner
├── pages/
│   ├── MembersPage.tsx              # Member directory with KPI summary cards (/members)
│   ├── RegisterMemberPage.tsx       # Member registration screen (/members/new)
│   ├── EditMemberPage.tsx           # Member editing screen (/members/:memberId/edit)
│   └── MemberProfilePage.tsx        # In-depth profile, bed history, & ledger (/members/:memberId)
├── services/
│   ├── member.service.ts            # getMembers, getMemberById, registerMember, updateMember, updateMemberStatus, getMemberPayments
│   ├── assignment.service.ts        # createAssignment, moveOutMember
│   ├── room.service.ts              # getRoomById
│   ├── bed.service.ts               # getBedById
│   └── floor.service.ts             # getAllFloors
├── types/
│   ├── member.types.ts              # MemberStatus, IdProofType, MemberListItemDto, MemberProfileDto, CreateMemberPayload, etc.
│   ├── assignment.types.ts          # Assignment DTOs
│   └── inventory.types.ts           # Floor, room, and bed inventory DTOs
└── routes/
    └── AppRoutes.tsx                # Registered routes: /members, /members/new, /members/:memberId, /members/:memberId/edit
```

---

## 3. Core Feature Workflows

### 3.1 Member Directory Dashboard (`/members`)
- **KPI Summary Cards**: Real-time counter metrics at the top of the directory:
  - **Total Members**: Count of all registered members.
  - **Active Members**: Members in `ACTIVE` account status.
  - **Inactive Members**: Members in `INACTIVE` account status.
  - **Currently Staying**: Members holding an active bed assignment.
  - **Not Assigned**: Active members awaiting bed allocation.
- **Search & Filtering**:
  - Live search input matching member full name, phone number, email address, or member ID.
  - Interactive status tabs (`All`, `Active`, `Inactive`, `Staying`, `Not Assigned`) displaying real-time counts.
- **Dual Presentation Layout**:
  - **Desktop View**: High-density table displaying Member ID, Name & Contact info, KYC document type, Account Status badge, Bed Occupancy badge (with room and bed code), and Action buttons (View Profile, Edit, Toggle Status).
  - **Mobile View**: Responsive card list presenting the same comprehensive details in an optimized touch-friendly card format.
- **Pagination**: Configurable page-based navigation with previous/next controls, page numbers, and total results count.

### 3.2 Member Registration (`/members/new`)
- **Form Sections**:
  1. **Personal Information**: Full Name, Email, Phone Number, Date of Birth, Gender (MALE, FEMALE, OTHER).
  2. **KYC Identification Proof**: Document Type (AADHAAR, PAN, PASSPORT, VOTER_ID, DRIVING_LICENSE) and Document Number with formatting validation.
  3. **Address Details**: Permanent address line, City, State, Pincode.
  4. **Emergency Contact**: Contact person name, relationship to member, and emergency contact phone number.
- **Business Rules**:
  - Validated using Zod on backend (`POST /api/members`) and pre-validated on the client.
  - Members are created in `ACTIVE` state.
  - **No automatic bed allocation**: Following operational requirements, bed assignment is managed intentionally via the floor/room inventory interface (`/floors` or `/rooms/:roomId`).
- **Post-Registration Navigation**: Automatically routes to the newly registered member's profile page (`/members/:memberId`) with a success banner.

### 3.3 Member Profile & Audit Ledger (`/members/:memberId`)
- **Profile Header**: Member avatar initials, full name, member ID badge, account status badge, occupancy status badge, and direct action buttons (Edit Profile, Change Status).
- **Contact & KYC Information**:
  - Email, Phone, Date of Birth, Gender, Full Address.
  - Masked KYC Document number (e.g., `XXXX-XXXX-1234` for privacy and security).
  - Emergency contact card with contact person, relationship, and click-to-call phone number.
- **Current Bed Occupancy Card**:
  - If member has an active bed assignment: Displays Room Number, Bed Code, Floor Number, Sharing Type, Monthly Agreed Rent, and Assignment Start Date, with a direct link to inspect the room (`/rooms/:roomId`).
  - If member has no active bed assignment: Displays an informative "No Active Bed Assignment" state with a prominent CTA button: "Assign to a Bed", routing the owner to the floor inventory (`/floors`).
- **Bed Assignment History**:
  - Complete chronological timeline of all historical bed assignments.
  - Displays Bed Code, Room Number, Sharing Type, Monthly Agreed Rent, Move-In Date, and Move-Out Date.
  - Historical records preserve previous tenancies when members move out (`POST /api/assignments/:id/move-out`) or reassign beds.
- **Financial Ledger Summary**:
  - Integrates with `GET /api/members/:memberId/payments`.
  - Shows total payments made, last payment date, and a recent payment transaction history table with receipt reference IDs, payment methods, and timestamps.

### 3.4 Member Information Editing (`/members/:memberId/edit`)
- Pre-populated form loaded via `GET /api/members/:memberId`.
- Allows updating phone number, email, address, and emergency contact details.
- Disables mutating un-editable historical fields such as KYC identification proof type.
- Submits updates via `PATCH /api/members/:memberId`.
- On success, returns to the member's profile page.

### 3.5 Member Status Management (`PATCH /api/members/:memberId/status`)
- **Status Decoupling**: Member status (`ACTIVE` vs `INACTIVE`) is decoupled from occupancy status (`Staying` vs `Not Assigned`).
- **Deactivation Restriction Enforcement**:
  - If an owner attempts to deactivate an `ACTIVE` member who currently occupies a bed, the confirmation dialog detects the active assignment and displays a warning banner:
    *"Cannot deactivate member while they occupy a bed. Please process move-out from Room {roomNumber} (Bed {bedCode}) first."*
  - The "Deactivate Member" button is disabled, and an action link directly navigates the owner to the occupied room details (`/rooms/:roomId`) to process the move-out.
  - This strictly mirrors the backend enforcement in `src/services/member.service.ts` line 482 (`ACTIVE_ASSIGNMENT_EXISTS` 400 Bad Request).
- **Reactivation**: Inactive members without active assignments can be reactivated freely with a single click.

---

## 4. Security & Architecture Compliance

1. **HTTP-Only Cookie Authentication**:
   - Authentication relies exclusively on HTTP-only, SameSite cookies (`staynest_token`).
   - No JWT, token strings, or sensitive session keys are stored in `localStorage` or `sessionStorage`.
   - Verified across all frontend source files via static AST audit in automated testing.
2. **Access Control & Protected Routes**:
   - All member management routes (`/members`, `/members/new`, `/members/:memberId`, `/members/:memberId/edit`) are wrapped within `<ProtectedRoute />` and `<DashboardLayout />`.
   - Unauthenticated requests are redirected immediately to `/login`.
3. **Data Integrity & Zero Mock Data**:
   - All displayed operational data is sourced directly from MySQL via Prisma ORM.
   - No hardcoded or mock members remain in the database.
   - All automated test scripts clean up their temporary test records after execution.

---

## 5. Verification & Test Suite

The automated test script `scripts/test-phase7c.ts` rigorously validates the complete Phase 7C implementation across 7 distinct test suites:

| Suite | Description | Assertions | Status |
|---|---|:---:|:---:|
| **Suite 1** | Frontend Component & Service File Integrity | 18 / 18 | **PASSED** |
| **Suite 2** | Security & Cookie Compliance (No Token Storage) | 48 / 48 | **PASSED** |
| **Suite 3** | Protected Route Enforcement & Auth Verification | 3 / 3 | **PASSED** |
| **Suite 4** | Member Registration Workflow (`POST /api/members`) | 12 / 12 | **PASSED** |
| **Suite 5** | Member Directory & Search/Filtering (`GET /api/members`) | 10 / 10 | **PASSED** |
| **Suite 6** | Member Profile & Historical Bed Assignments | 14 / 14 | **PASSED** |
| **Suite 7** | Status Management & Active Assignment Restriction | 12 / 12 | **PASSED** |
| **Total** | **Phase 7C Automated Test Suite** | **117 / 117** | **100% PASSED** |

### Complete Regression Verification Results
All previous backend and frontend test suites pass 100% without regression:
- **Authentication Security Tests (`npm run test:auth`)**: 15/15 assertions PASSED
- **Phase 4 Floor, Room & Bed APIs (`npm run test:phase4`)**: 16/16 assertions PASSED
- **Phase 5A Member Management APIs (`npm run test:phase5a`)**: 18/18 assertions PASSED
- **Phase 5B Bed Allocation APIs (`npm run test:phase5b`)**: 22/22 assertions PASSED
- **Phase 6A Monthly Rent Generation (`npm run test:phase6a`)**: PASSED
- **Phase 6B Payment Management APIs (`npm run test:phase6b`)**: PASSED
- **Phase 7A Frontend Foundation & Auth (`npm run test:phase7a`)**: 91/91 assertions PASSED
- **Phase 7B Floor, Room & Bed UI (`npm run test:phase7b`)**: 245/245 assertions PASSED
- **Phase 7C Member Management UI (`npm run test:phase7c`)**: 117/117 assertions PASSED
- **Database Verification (`npm run db:verify`)**: 14 tables verified, 128 beds available, 0 mock members.
