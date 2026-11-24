# StayNest – Room Management UI/UX Specification

**Document Version:** 1.0  
**Interface Focus:** Owner Operational Dashboard & Visual Room Management  
**Target Viewports:** Responsive Web (Desktop Workstations, Tablets, Mobile Screens)  
**Aesthetic Style:** Clean, Modern, Minimal, High-Contrast Data Density  

---

## 1. Design Principles & Layout Architecture

### 1.1 Visual Hierarchy
The StayNest dashboard prioritizes operational clarity. The PG owner must be able to understand the occupancy and financial posture of the entire 128-bed property within 3 seconds of loading the screen.

```
+-----------------------------------------------------------------------------------------+
| [StayNest Logo]  StayNest Bengaluru Main (36 Rooms · 128 Beds)        [🔔 3] [Owner 👤] |
+-----------------------------------------------------------------------------------------+
| TOTAL OCCUPANCY: 112/128 (87.5%)  |  EXPECTED: ₹9,62,000  |  COLLECTED: ₹8,10,000      |
+-----------------------------------------------------------------------------------------+
| [ Floor 1 (28/32) ]  | *[ Floor 2 (30/32) ]* |  [ Floor 3 (27/32) ]  |  [ Floor 4 (27/32) ]|
+-----------------------------------------------------------------------------------------+
| SELECTED: FLOOR 2  (Occupancy: 30 Occupied · 2 Available · 93.8%)                       |
|                                                                                         |
| [Room 201 · 4-Sharing]   [Room 202 · 4-Sharing]   [Room 203 · 4-Sharing]                |
| ₹7,500/mo · 4/4 Occupied  ₹7,500/mo · 3/4 Occupied  ₹7,500/mo · 4/4 Occupied            |
| [🛏️A:🔴] [🛏️B:🔴]        [🛏️A:🔴] [🛏️B:🟢]        [🛏️A:🔴] [🛏️B:🔴]                    |
| [🛏️C:🔴] [🛏️D:🔴]        [🛏️C:🔴] [🛏️D:🔴]        [🛏️C:🔴] [🛏️D:🔴]                    |
|                                                                                         |
| [Room 204 · 4-Sharing]   [Room 205 · 4-Sharing]   [Room 206 · 3-Sharing]                |
| ₹7,500/mo · 4/4 Occupied  ₹7,500/mo · 4/4 Occupied  ₹8,000/mo · 2/3 Occupied            |
| ...                      ...                      [🛏️A:🔴] [🛏️B:🟢]                    |
|                                                   [🛏️C:🔴]                              |
|                                                                                         |
| [Room 207 · 3-Sharing]   [Room 208 · 3-Sharing]   [Room 209 · 3-Sharing]                |
| ₹8,000/mo · 3/3 Occupied  ₹8,000/mo · 3/3 Occupied  ₹8,000/mo · 3/3 Occupied            |
+-----------------------------------------------------------------------------------------+
```

---

## 2. Dynamic Occupancy Header & Floor Tabs

### 2.1 Total PG Occupancy Summary Bar
Located immediately below the global navigation bar, this sticky bar summarizes the entire property:
* **Total Rooms:** `36` (Constant)
* **Total Beds:** `128` (Constant)
* **Active Occupancy:** Calculated dynamically: `${occupiedBeds}/128 Beds (${occupancyPercentage}%)`
* **Available Beds:** Dynamic count with an accent badge (e.g., `16 Beds Free`)
* **Financial Barometer:** Expected Monthly Rent vs. Rent Collected vs. Pending Rent

### 2.2 Four Floor Selection Tabs
Four persistent tabs allow instantaneous navigation across the building:
1. `Floor 1` (Rooms 101–109): Displays live occupancy pill: e.g. `28/32 Occupied (87.5%)`
2. `Floor 2` (Rooms 201–209): Displays live occupancy pill: e.g. `30/32 Occupied (93.8%)`
3. `Floor 3` (Rooms 301–309): Displays live occupancy pill: e.g. `27/32 Occupied (84.4%)`
4. `Floor 4` (Rooms 401–409): Displays live occupancy pill: e.g. `27/32 Occupied (84.4%)`

* **Interaction:** Clicking a tab switches the visible room grid without a full-page reload, updating the URL query param (e.g. `?floor=2`).

---

## 3. Room Card Specification

On the selected floor, exactly **9 room cards** are displayed in a responsive 3×3 grid (on desktop) or 1-column list (on mobile).

### 3.1 Card Structure
* **Header Section:**
  * Room Number: Large, clear typeface (e.g., `Room 204`).
  * Sharing Category Badge: 
    * Rooms 1–5: `4-Sharing` (Blue pill badge `#DBEAFE`, text `#1E40AF`).
    * Rooms 6–9: `3-Sharing` (Purple pill badge `#F3E8FF`, text `#6B21A8`).
  * Default Rent Tag: Clearly visible per-member rate:
    * 4-Sharing: `₹7,500 / month per bed`
    * 3-Sharing: `₹8,000 / month per bed`
  * Room Occupancy Counter: e.g., `3/4 Beds Occupied` or `All Beds Occupied` (pill highlights in emerald if all beds are full).
* **Bed Grid Container:**
  * 4-Sharing Rooms: 2×2 grid layout displaying beds `A`, `B`, `C`, and `D`.
  * 3-Sharing Rooms: 3-column or 2+1 layout displaying beds `A`, `B`, and `C`.
  * Each slot contains one **3D Isometric Bed Component**.

---

## 4. Reusable 3D Isometric Bed Component

### 4.1 Strict Architectural Constraints
* **Allowed:** Pure, lightweight, vector-based SVG or CSS isometric projection.
* **STRICTLY PROHIBITED:**
  * Realistic 3D mesh files (`.glb`, `.gltf`, `.obj`).
  * Three.js, Babylon.js, or WebGL rendering contexts.
  * React Three Fiber (`@react-three/fiber`, `@react-three/drei`).
  * External raster textures or heavy canvas libraries.

### 4.2 Isometric Bed Artwork Specification
The bed component is a single, reusable React component instantiated **128 times** across the dashboard. Its visual appearance is driven strictly by database state (`AVAILABLE` vs `OCCUPIED`).

#### Visual State Design:
* **AVAILABLE Bed:**
  * **Bedspread / Blanket Color:** Vibrant Emerald Green (`#10B981` / `#059669`).
  * **Mattress / Pillow:** Clean Off-White (`#F9FAFB`).
  * **Bed Frame:** Warm Natural Wood / Slate Gray (`#475569`).
  * **Shadow:** Soft isometric ambient occlusion (`rgba(0, 0, 0, 0.08)`).
  * **Hover Effect:** Elevates slightly (`translateY(-4px)`), green glow (`0 8px 16px rgba(16, 185, 129, 0.25)`), cursor becomes pointer.
* **OCCUPIED Bed:**
  * **Bedspread / Blanket Color:** Rich Crimson / Rose Red (`#EF4444` / `#DC2626`).
  * **Mattress / Pillow:** Crisp Off-White (`#F3F4F6`).
  * **Bed Frame:** Charcoal (`#334155`).
  * **Shadow:** Grounding shadow.
  * **Hover Effect:** Elevates slightly (`translateY(-4px)`), red glow (`0 8px 16px rgba(239, 68, 68, 0.25)`), cursor becomes pointer.
* **MAINTENANCE Bed (Optional State):**
  * **Bedspread Color:** Muted Amber / Yellow (`#F59E0B`).

#### Vector Isometric SVG Implementation (Reusable Component):

```tsx
import React, { useState } from "react";

export type BedStatus = "AVAILABLE" | "OCCUPIED" | "MAINTENANCE";

interface IsometricBedProps {
  bedCode: string;          // e.g. "201-A"
  bedNumber: string;        // e.g. "A"
  roomNumber: string;       // e.g. "201"
  status: BedStatus;        // Live database status
  monthlyRent: number;      // e.g. 7500 or 8000
  occupantName?: string;    // e.g. "Rahul Sharma" (if occupied)
  onClick: () => void;
}

export const IsometricBed: React.FC<IsometricBedProps> = ({
  bedCode,
  bedNumber,
  roomNumber,
  status,
  monthlyRent,
  occupantName,
  onClick,
}) => {
  const [hasSvgError, setHasSvgError] = useState(false);

  const isAvailable = status === "AVAILABLE";
  const isOccupied = status === "OCCUPIED";

  // Dynamic Theme Colors
  const theme = isAvailable
    ? {
        sheet: "#10B981",       // Emerald 500
        sheetDark: "#059669",   // Emerald 600
        pillow: "#ECFDF5",      // Emerald 50
        accent: "#047857",      // Emerald 700
        badgeBg: "bg-emerald-50",
        badgeText: "text-emerald-700",
        badgeBorder: "border-emerald-200",
        label: "Available",
      }
    : {
        sheet: "#EF4444",       // Rose/Red 500
        sheetDark: "#DC2626",   // Rose/Red 600
        pillow: "#FEF2F2",      // Red 50
        accent: "#B91C1C",      // Red 700
        badgeBg: "bg-red-50",
        badgeText: "text-red-700",
        badgeBorder: "border-red-200",
        label: "Occupied",
      };

  const formattedRent = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(monthlyRent);

  const accessibleLabel = `${bedCode}: ${theme.label} - ${formattedRent}/month${
    occupantName ? ` - Occupant: ${occupantName}` : ""
  }`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={accessibleLabel}
      className={`group relative flex flex-col items-center justify-between p-3 rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
        isAvailable
          ? "border-emerald-200 bg-emerald-50/30 hover:bg-emerald-50/70 hover:border-emerald-400 focus:ring-emerald-500"
          : "border-red-200 bg-red-50/30 hover:bg-red-50/70 hover:border-red-400 focus:ring-red-500"
      }`}
    >
      {/* Bed Header: Code & Status */}
      <div className="w-full flex items-center justify-between text-xs mb-1">
        <span className="font-bold text-gray-800 tracking-wide">
          Bed {bedNumber}
        </span>
        <span
          className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}
        >
          {theme.label}
        </span>
      </div>

      {/* Isometric Bed Artwork or Fallback */}
      <div className="w-24 h-24 relative flex items-center justify-center my-1 transition-transform duration-200 group-hover:scale-105">
        {!hasSvgError ? (
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full drop-shadow-md"
            onError={() => setHasSvgError(true)}
          >
            {/* Ground Shadow */}
            <ellipse
              cx="60"
              cy="85"
              rx="45"
              ry="18"
              fill="rgba(0, 0, 0, 0.08)"
            />

            {/* Isometric Wooden Bed Frame */}
            {/* Base platform */}
            <path
              d="M 20 65 L 60 85 L 100 65 L 60 45 Z"
              fill="#475569"
            />
            {/* Frame depth / legs */}
            <path
              d="M 20 65 L 20 72 L 60 92 L 60 85 Z"
              fill="#334155"
            />
            <path
              d="M 60 85 L 60 92 L 100 72 L 100 65 Z"
              fill="#1E293B"
            />

            {/* Mattress Side */}
            <path
              d="M 23 62 L 23 57 L 60 76 L 60 81 Z"
              fill="#E2E8F0"
            />
            <path
              d="M 60 81 L 60 76 L 97 57 L 97 62 Z"
              fill="#CBD5E1"
            />

            {/* Mattress Top / Fitted Sheet (Dynamic Status Color) */}
            <path
              d="M 23 57 L 60 76 L 97 57 L 60 38 Z"
              fill={theme.sheet}
            />

            {/* Folded Duvet / Blanket Accent */}
            <path
              d="M 35 63 L 60 76 L 97 57 L 72 44 Z"
              fill={theme.sheetDark}
            />

            {/* Isometric Pillow */}
            <path
              d="M 45 45 L 60 52 L 72 46 L 57 39 Z"
              fill={theme.pillow}
              stroke="#D1D5DB"
              strokeWidth="0.5"
            />

            {/* Headboard */}
            <path
              d="M 58 36 L 98 56 L 98 44 L 58 24 Z"
              fill="#334155"
            />
            <path
              d="M 54 38 L 58 36 L 58 24 L 54 26 Z"
              fill="#475569"
            />
          </svg>
        ) : (
          /* Graceful Fallback if SVG fails */
          <div
            className={`w-16 h-16 rounded-lg flex flex-col items-center justify-center font-bold text-sm ${theme.badgeBg} ${theme.badgeText} border ${theme.badgeBorder}`}
          >
            <span>🛏️</span>
            <span className="text-[10px] mt-1">{theme.label}</span>
          </div>
        )}
      </div>

      {/* Bed Footer: Rent & Quick Info */}
      <div className="w-full text-center mt-1">
        <span className="text-[11px] font-medium text-gray-500">
          {formattedRent}/mo
        </span>
        {isOccupied && occupantName && (
          <p className="text-[11px] font-semibold text-gray-800 truncate max-w-[100px] mx-auto">
            {occupantName}
          </p>
        )}
      </div>
    </button>
  );
};
```

---

## 5. Bed Click Interactions & Modal Specifications

### 5.1 Interaction: Clicking an AVAILABLE Bed (Check-In Workflow)
When an available (Green) bed is clicked, an **"Assign Member (Check-In)"** modal or slide-over drawer is opened.

#### Form Structure & Pre-filled Data:
* **Context Banner:**
  * Displays: `Floor ${floorNumber} · Room ${roomNumber} · Bed ${bedNumber} (${bedCode})`
  * Default Monthly Rent: `₹7,500` (for 4-sharing) or `₹8,000` (for 3-sharing).
* **Section 1: Member Personal Information:**
  * `Full Name` (Text input, Required)
  * `Phone Number` (10-digit number, Required, Validates Indian mobile format)
  * `Email Address` (Email input, Optional)
  * `Govt ID Proof Type` (Dropdown: `Aadhaar Card`, `PAN Card`, `Passport`, `Voter ID`)
  * `Govt ID Proof Number` (Text input, Required)
* **Section 2: Emergency Contact Information:**
  * `Emergency Contact Name` (Text input, Required)
  * `Relationship` (Text input: e.g. `Father`, `Mother`, `Guardian`, `Friend`)
  * `Emergency Contact Phone` (10-digit number, Required)
* **Section 3: Assignment & Commercial Terms:**
  * `Joining / Check-In Date` (Date picker, defaults to Today)
  * `Agreed Monthly Rent (₹)` (Numeric input, pre-populated with room category default, editable by owner)
  * `Security Deposit Collected (₹)` (Numeric input, e.g. `₹10,000`, Required)
  * `Rent Due Day of Month` (Number dropdown: 1 to 28, defaults to `5th of every month`)
  * `Internal Notes` (Textarea, Optional)
* **Action Buttons:**
  * `Cancel` (Dismisses modal without changes)
  * `Confirm Bed Assignment` (Submits transaction to backend, disables button with spinner)
* **Error Handling:**
  * If the bed was concurrently allocated by another user, surfaces: *"This bed was just assigned to another member. Please select another bed."*

---

### 5.2 Interaction: Clicking an OCCUPIED Bed (Tenant Details & Actions)
When an occupied (Red) bed is clicked, a **"Bed Details & Occupant Profile"** drawer opens.

#### Information Displayed:
* **Header:** `Room ${roomNumber} - Bed ${bedNumber} (${bedCode})`
* **Occupant Summary Card:**
  * Full Name (e.g., `Rahul Sharma`)
  * Mobile Phone with one-click **Call** and **WhatsApp** shortcuts
  * Email Address
  * Joining Date (e.g., `12-Jul-2026`) & Duration of Stay (e.g., `4 months, 12 days`)
  * Emergency Contact: `Sunil Sharma (Father) · +91 98450 12345`
* **Financial Status Card:**
  * Agreed Monthly Rent: `₹7,500.00`
  * Security Deposit Held: `₹10,000.00`
  * Current Billing Period (`2026-11`):
    * Status: `PAID` (Green badge) / `PENDING` (Orange badge) / `OVERDUE` (Red badge)
    * Amount Due: `₹0.00` or `₹7,500.00`
  * Last Payment Recorded: `₹7,500 on 04-Nov-2026 (UPI - Ref: UPI/202611/8921)`
* **Operational Actions:**
  * `Record Rent Payment`: Opens payment settlement modal to log cash, UPI, or bank transfer.
  * `View Full Member Profile`: Navigates to complete tenant file with full payment history and complaints.
  * `Initiate Vacate / Check-Out`: Opens move-out workflow dialog to record vacate date, settle final dues, and return security deposit.

---

## 6. Accessibility & Responsiveness

* **Accessibility Standards:**
  * Every bed button carries an explicit `aria-label` detailing bed code, occupancy status, and price.
  * Full keyboard navigation: Owners can use `Tab` to navigate through room cards and beds, and `Enter` or `Space` to open details.
  * Color contrast ratios for text and badges strictly meet WCAG 2.1 AA standards (minimum 4.5:1).
* **Responsive Breakpoints:**
  * **Desktop (≥ 1280px):** 3-column room grid with all 9 cards visible; 2×2 or 3×1 isometric bed artwork rendered in full isometric detail.
  * **Tablet (768px – 1279px):** 2-column room grid with smooth vertical scroll; bed touch targets minimum 48×48px.
  * **Mobile (< 768px):** 1-column room cards; horizontal scrollable floor tabs; compact isometric bed cards with sticky summary bar.
