# StayNest – Phase 7A: Frontend Foundation & Authentication Integration

## 1. Architectural Overview

StayNest is an enterprise-grade PG management system tailored for single-property PG operations in Bengaluru, Karnataka. **Phase 7A** delivers a modern, robust, and secure frontend foundation built with:

- **React 18**: Component-driven architecture using functional components and custom hooks.
- **Vite 6**: Next-generation frontend build tooling delivering lightning-fast Hot Module Replacement (HMR) and optimized rollup production bundles.
- **TypeScript 5 (Strict Mode)**: Comprehensive static type safety with 100% strict compiler checks and no implicit `any`.
- **Tailwind CSS 3**: Utility-first responsive design system configured with standard corporate palettes (Indigo, Slate, Emerald, Rose).
- **Lucide React**: Clean, lightweight, consistent SVG iconography for all navigation, actions, and status indicators.
- **Axios**: Centralized HTTP client configured with automatic cookie forwarding (`withCredentials: true`) and centralized error handling.
- **React Router DOM v6**: Declarative client-side routing with nested layout routes, authenticated role guards, and public redirection.

---

## 2. Directory Structure

The frontend foundation resides entirely within `frontend/`:

```
frontend/
├── dist/                      # Production build output
│   ├── index.html
│   └── assets/                # Minified and gzip-optimized CSS/JS bundles
├── node_modules/              # 163 installed packages
├── public/                    # Static assets
├── src/
│   ├── assets/                # Static imports
│   ├── components/
│   │   └── common/
│   │       └── LoadingSpinner.tsx    # Accessible, responsive loading spinner
│   ├── context/
│   │   └── AuthContext.tsx           # Global authentication state provider & hook
│   ├── layouts/
│   │   └── DashboardLayout.tsx       # Responsive app shell (sidebar, topbar, content)
│   ├── pages/
│   │   ├── DashboardPlaceholderPage.tsx # Overview & system readiness dashboard
│   │   ├── LoginPage.tsx             # Professional owner authentication screen
│   │   └── NotFoundPage.tsx          # Branded 404 error page with navigation back
│   ├── routes/
│   │   ├── AppRoutes.tsx             # Declarative route configuration
│   │   ├── ProtectedRoute.tsx        # Role-based route guard (requires OWNER)
│   │   └── PublicRoute.tsx           # Redirects authenticated users from /login
│   ├── services/
│   │   ├── api.ts                    # Centralized Axios client (withCredentials: true)
│   │   └── auth.service.ts           # Authentication API integration methods
│   ├── types/
│   │   └── auth.types.ts             # TypeScript definitions for User, Auth, Responses
│   ├── App.tsx                       # Root application component with providers
│   ├── index.css                     # Tailwind CSS directives and custom typography
│   ├── main.tsx                      # Application DOM mount entry point
│   └── vite-env.d.ts                 # Vite client type references
├── .env.example                      # Frontend environment variable template
├── index.html                        # HTML5 document template
├── package.json                      # Frontend dependencies and npm scripts
├── postcss.config.js                 # PostCSS configuration for Tailwind CSS
├── tailwind.config.js                # Tailwind theme customization
├── tsconfig.json                     # Strict TypeScript compiler options
└── vite.config.ts                    # Vite dev server (port 3000) & proxy configuration
```

---

## 3. Authentication & Security Architecture

### Zero-Storage Token Policy
In strict compliance with modern web application security principles and OWASP recommendations:
- **No JWT tokens** are stored in `localStorage`, `sessionStorage`, or JavaScript memory variables across sessions.
- Authentication relies exclusively on **HTTP-only, SameSite cookies** (`staynest_token`) set and cleared by the backend.
- Prevents cross-site scripting (XSS) attacks from exfiltrating sensitive session credentials.

### Centralized Axios Client (`frontend/src/services/api.ts`)
```typescript
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true, // Forces browser to send HTTP-only cookies on every request
  headers: {
    'Content-Type': 'application/json',
  },
});
```
- Includes a global response interceptor that translates backend `ApiResponse` errors and operational error codes into user-friendly messages while retaining structured error details.

### Authentication Context (`frontend/src/context/AuthContext.tsx`)
- Exports `AuthProvider` and `useAuth()` hook.
- State:
  - `user`: Authenticated `User | null`
  - `isAuthenticated`: `boolean`
  - `isLoading`: `boolean` (prevents premature rendering/redirect during initial handshake)
- Methods:
  - `login(email, password)`: Submits credentials; updates state upon HTTP 200.
  - `logout()`: Invalids server session via `POST /api/auth/logout`, clears cookies, and resets local state to `null`.
  - `refreshSession()`: Re-queries `GET /api/auth/status` to synchronize state with the server.
- Session Bootstrapping: On application mount, `AuthContext` immediately invokes `checkStatus()`. If an active session cookie exists, the user's profile is loaded seamlessly.

---

## 4. Routing Architecture & Route Guards

### Declarative Route Map (`frontend/src/routes/AppRoutes.tsx`)

| Path | Guard | Target Component | Description |
| :--- | :--- | :--- | :--- |
| `/login` | `PublicRoute` | `LoginPage` | Redirects to `/` (or originally requested URL) if already authenticated. |
| `/` | `ProtectedRoute` | `DashboardLayout` -> `DashboardPlaceholderPage` | Core operations portal for authenticated `OWNER`. |
| `/floors` | `ProtectedRoute` | `DashboardLayout` -> `DashboardPlaceholderPage` | Floor inventory overview placeholder. |
| `/rooms` | `ProtectedRoute` | `DashboardLayout` -> `DashboardPlaceholderPage` | Room inventory overview placeholder. |
| `/beds` | `ProtectedRoute` | `DashboardLayout` -> `DashboardPlaceholderPage` | Bed matrix overview placeholder. |
| `/members` | `ProtectedRoute` | `DashboardLayout` -> `DashboardPlaceholderPage` | Member management placeholder. |
| `/allocations` | `ProtectedRoute` | `DashboardLayout` -> `DashboardPlaceholderPage` | Bed allocations placeholder. |
| `/rent` | `ProtectedRoute` | `DashboardLayout` -> `DashboardPlaceholderPage` | Rent generation & ledger placeholder. |
| `/payments` | `ProtectedRoute` | `DashboardLayout` -> `DashboardPlaceholderPage` | Payment records & receipts placeholder. |
| `/reports` | `ProtectedRoute` | `DashboardLayout` -> `DashboardPlaceholderPage` | Analytics placeholder. |
| `/settings` | `ProtectedRoute` | `DashboardLayout` -> `DashboardPlaceholderPage` | Owner preferences placeholder. |
| `*` | None | `NotFoundPage` | 404 handler with return navigation. |

### Deep-Link State Preservation
When an unauthenticated user attempts to visit a protected route (e.g. `/rent`), `ProtectedRoute` preserves the attempted path in React Router's location state:
```typescript
<Navigate to="/login" state={{ from: location }} replace />
```
Upon successful login, `LoginPage` automatically redirects the user back to `location.state.from` (defaulting to `/` if none).

---

## 5. UI Shell & Design System

### `DashboardLayout`
- **Sidebar**:
  - Desktop: Fixed 64-width sidebar styled in Slate 900 with Indigo accents.
  - Mobile: Slide-over drawer with backdrop blur and animated toggle.
  - 10 distinct navigation items with Lucide icons and active route highlighting.
  - Property summary badge ("StayNest PG • Bengaluru").
- **Top Navigation Bar**:
  - Responsive hamburger trigger for mobile viewports.
  - User greeting with active status indicator.
  - Role pill (`OWNER`).
  - Interactive logout button with confirmation handling.
- **Main Container**:
  - Full-height flex layout with maximum content width restriction and smooth scrolling.

### `LoginPage`
- Modern, clean property management login card.
- Features:
  - Form validation (email format, minimum password length).
  - Show/Hide password toggle.
  - Inline error banner for invalid credentials or operational errors.
  - Animated loading spinner during submission.
  - Demo owner credentials helper card for local testing (`vidyadharka0@gmail.com`).

### `DashboardPlaceholderPage`
- Verified inventory statistics counters:
  - **4 Floors** (Ground to 3rd Floor)
  - **36 Rooms** (9 per floor)
  - **128 Beds** (80 Four-Sharing + 48 Three-Sharing)
  - **System Status: Active**
- Milestone readiness checklist confirming all 8 completed modules (Phase 1 through Phase 7A).
- Phase 7B preview card highlighting upcoming interactive widgets.

---

## 6. Development & Production Operations

### Development Mode
To run both backend and frontend concurrently during development:

1. **Start Backend Server**:
   ```bash
   npm run dev
   # Runs Express API on http://localhost:5000
   ```

2. **Start Frontend Dev Server**:
   ```bash
   npm run frontend:dev
   # Or inside frontend/: npm run dev
   # Runs Vite on http://localhost:3000
   ```

3. **Vite Proxy Configuration**:
   All `/api` requests from `http://localhost:3000` are seamlessly proxied to `http://localhost:5000`, preserving cookies and resolving CORS during local development.

### Production Build
To create a production-ready static bundle:
```bash
npm run frontend:build
# Or inside frontend/: npm run build
```
- Outputs optimized static HTML, CSS, and JS to `frontend/dist/`.
- Bundle performance:
  - CSS: ~22 kB (~4.8 kB gzipped)
  - JS: ~264 kB (~85.8 kB gzipped)

---

## 7. Verification & Automated Test Suite

The automated test script (`scripts/test-phase7a.ts`) performs 60 discrete assertions across 6 test suites:

- **Suite 1: Frontend Project Structure & Artifacts**: Validates configuration files, dependencies, and `dist/index.html` build output.
- **Suite 2: Frontend Security Audit**: Recursively audits all frontend TypeScript files to ensure zero sensitive tokens in `localStorage` or `sessionStorage`; verifies `withCredentials: true`.
- **Suite 3: Unauthenticated Boundaries**: Validates that unauthenticated requests to `/api/auth/status`, `/api/auth/me`, and `/api/floors` reject appropriately.
- **Suite 4: Owner Authentication Lifecycle**: Validates invalid password rejection (401), valid owner login (200), HTTP-only SameSite cookie creation, and CORS headers (`http://localhost:3000` with credentials).
- **Suite 5: Authenticated Session Validation**: Validates session persistence across requests, profile lookup (`/api/auth/me`), and protected floor inventory retrieval.
- **Suite 6: Session Termination (Logout)**: Validates server-side session revocation and client cookie clearing.

```bash
npm run test:phase7a
```
**Result: 60/60 PASSED (100%)**
