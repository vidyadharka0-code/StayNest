# StayNest – Application Security & Threat Model

## 1. Executive Summary & Security Posture

StayNest is architected around the core security principles of **Defense in Depth**, **Least Privilege**, **Zero Client-Side Token Exposure**, and **Strict Tenant Isolation**. Designed for PG hostel operations managing identity and financial transactions, the platform enforces hardened cryptographic authentication, strict HTTP-only cookie session handling, server-side token invalidation, role-based access control (RBAC), and runtime input validation.

---

## 2. Authentication & Session Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User as Client Browser
    participant API as Express API Server
    participant Auth as Auth Middleware
    participant DB as MySQL Database

    User->>API: POST /api/auth/login (email, password)
    API->>DB: Query User & verify bcrypt password hash (timing-safe)
    API->>DB: Read user.tokenVersion
    API-->>User: Set-Cookie: staynest_token (HTTP-only, SameSite, Secure, 7d)
    
    Note over User,API: Subsequent Authenticated Request
    User->>API: GET /api/members (Cookie sent automatically by browser)
    API->>Auth: Extract staynest_token from HTTP-only Cookie
    Auth->>Auth: Verify JWT signature (HS256) & expiration
    Auth->>DB: Query User active status & tokenVersion
    Auth->>Auth: Verify user.tokenVersion === payload.tokenVersion
    Auth->>API: Attach req.user (id, role, etc.)
    API->>DB: Execute query with tenant/role filter
    API-->>User: JSON Response payload

    Note over User,API: Session Termination & Server-Side Invalidation Flow
    User->>API: POST /api/auth/logout (or /change-password)
    API->>DB: UPDATE users SET token_version = token_version + 1
    API-->>User: Clear-Cookie: staynest_token
    Note over User,API: Any prior token now instantly rejected with 401 SESSION_REVOKED
```

### 2.1 Single Secure HTTP-Only Cookie Session Model
- **Zero Client-Side Token Exposure**: Neither access tokens nor refresh tokens are ever stored in browser `localStorage`, `sessionStorage`, or JavaScript window variables.
- **Single HTTP-Only Session Cookie**:
  - **Cookie Name**: `env.COOKIE_NAME` (configured as `staynest_token`).
  - **Cookie Security Attributes**:
    - `httpOnly: true`: Completely inaccessible to client-side JavaScript (`document.cookie` cannot inspect or steal the session token), eliminating session theft via Cross-Site Scripting (XSS).
    - `secure: env.NODE_ENV === "production"`: Enforced over HTTPS in production.
    - `sameSite: env.NODE_ENV === "production" ? "strict" : "lax"`: Mitigates cross-site request forgery attacks.
    - `path: "/"`: Available across all application routes.
    - `maxAge: 7 * 24 * 60 * 60 * 1000`: 7-day session window.
- **JWT Signature & Algorithms**:
  - Tokens are signed with `env.JWT_SECRET` (minimum 32 characters enforced at startup).
  - Explicit algorithm pinning to `HS256` prevents algorithm downgrade and `"none"`-algorithm spoofing attacks.

### 2.2 Server-Side Session Invalidation (`tokenVersion`)
- The `users` database table maintains an integer column `token_version` (default: 1).
- The signed JWT payload contains `{ userId, email, role, tokenVersion }`.
- On every protected request, `src/middleware/auth.middleware.ts` extracts the user record and verifies:
  ```typescript
  if (user.tokenVersion !== payload.tokenVersion) {
    throw new AppError("Your session has been invalidated or revoked. Please log in again.", 401, undefined, "SESSION_REVOKED");
  }
  ```
- **Instant Revocation**:
  - When a user logs out (`logoutUser`), the server executes `prisma.user.update({ data: { tokenVersion: { increment: 1 } } })`.
  - When a user changes their password (`changeUserPassword`), the server increments `tokenVersion` and issues a newly signed cookie for the new version.
  - All existing tokens signed with previous `tokenVersion` values are immediately rendered invalid across all devices.

---

## 3. Authorization & Role-Based Access Control (RBAC)

The system distinguishes between three distinct authorization roles:

| Role | Scope | Capabilities | Restrictions |
| :--- | :--- | :--- | :--- |
| **`OWNER`** | System-wide Property Administrator | Full access to rooms, beds, members, rent rolls, payments, financial reversals, expenses, audit logs, and analytics. | None within the property instance. |
| **`MANAGER`** | Operational PG Warden | Manage member onboarding, bed assignments, payments, announcements, and complaints. | Cannot reverse finalized financial payments; cannot purge audit logs. |
| **`MEMBER`** | Resident (Student / Working Professional) | Access to Resident Dashboard, personal tenancy details, rent payment receipts, complaint submission, and property announcements. | Strictly isolated to personal records (`req.user`). Cannot view other residents' data. |

### 3.1 Resident Tenant Isolation & IDOR Elimination
Resident requests to `/api/member-portal/*` pass through strict identity resolution:
1. `requireRole(UserRole.MEMBER)` ensures only verified residents access the portal.
2. The controller never accepts `memberId` from URL route parameters or request bodies.
3. The service layer resolves the resident via `getMemberForUser(req.user)` using the authenticated user's verified phone/email.
4. Ownership checks on receipts (`payment.memberId === member.id`) and complaints (`complaint.memberId === member.id`) return HTTP 404 if a user attempts to probe resources belonging to other residents.

---

## 4. Sensitive Data Protection & KYC Redaction

### 4.1 KYC Redaction Standard
Residents submit government-issued identification (Aadhaar, PAN, Voter ID, Passport) during onboarding.
- **API Redaction**: Endpoints serving member details to frontends automatically mask identity numbers using `maskIdProof()`:
  - Aadhaar / ID Proof: `XXXXXXXX9012` (only last 4 digits visible).
- **Frontend Display**: Read-only labels clearly indicate masked status to prevent inadvertent shoulder-surfing disclosure in shared PG spaces.

---

## 5. Input Validation & Defense-in-Depth

### 5.1 Runtime Zod Validation
Every incoming mutation (`POST`, `PUT`, `PATCH`) is validated against strict Zod runtime schemas before controller execution:
- Type safety is enforced at runtime, stripping unknown properties (`strip()`).
- Coercion vulnerabilities and SQL injection strings are rejected with structured `400 Bad Request` validation error payloads.

### 5.2 CSRF & Origin Protection
The `src/middleware/csrfProtection.ts` middleware verifies `Origin` and `Referer` headers for all state-changing HTTP methods (`POST`, `PUT`, `PATCH`, `DELETE`):
- Confirms requests originate from allowed host headers or configured CORS origins (`CORS_ORIGIN`).
- Blocks untrusted cross-origin requests with HTTP 403 `CSRF_UNTRUSTED_ORIGIN`.

### 5.3 HTTP Security Headers
The backend utilizes `helmet` to inject industry-standard security headers:
- `Content-Security-Policy` (CSP)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY` (Clickjacking prevention)
- `Strict-Transport-Security` (HSTS enabled in production)
- `Referrer-Policy: strict-origin-when-cross-origin`

---

## 6. Member Account Onboarding & Password Recovery Security

### 6.1 Cryptographic Token Architecture
- **Entropy & Generation**: Tokens are generated via `crypto.randomBytes(32).toString("hex")`, producing 64-character high-entropy hex strings (256 bits of cryptographic entropy).
- **Hashed-at-Rest Storage**: Plaintext tokens are NEVER stored in the database. Only their SHA-256 digests (`crypto.createHash("sha256").update(token).digest("hex")`) are stored in the `account_tokens` table. In the event of an unauthorized database dump, raw tokens cannot be recovered or used.
- **Single-Use Enforcement**: Tokens record `used_at` timestamps upon successful consumption inside an ACID transaction. Any subsequent attempt to reuse a consumed token is rejected with HTTP 400 `TOKEN_ALREADY_USED`.
- **Granular Expirations**:
  - Activation Tokens: strictly expire after **24 hours**.
  - Password Reset Tokens: strictly expire after **30 minutes**.
- **Automatic Invalidation of Prior Tokens**: When a new invitation is sent or resent, or a new password reset is requested, all prior unused tokens of that type for the user are transactionally marked `revoked_at = NOW()`.

### 6.2 Anti-Enumeration Protections
- **Generic Responses**: The password recovery endpoint (`POST /api/auth/member/forgot-password`) always returns an identical generic response:
  > *"If an eligible account exists for this email, password reset instructions will be sent."*
- **Role Isolation**: Only active accounts with `role: "MEMBER"` can receive password reset tokens. Administrative `OWNER` accounts cannot use member password recovery endpoints.
- **Timing Defense**: Requests for non-existent users undergo identical execution paths to prevent side-channel timing analysis.

### 6.3 Server-Side Session Revocation on Recovery & Suspension
- **Instant Revocation on Password Reset**: Upon successful password reset, the user's `tokenVersion` is automatically incremented in MySQL. All active JWT sessions across all devices and browsers are immediately revoked (HTTP 401 `SESSION_REVOKED`).
- **Instant Revocation on Suspension**: When an owner suspends a member account, `tokenVersion` is incremented and `isActive` is set to `false`. Any ongoing session is terminated on the next API call, and login attempts are blocked with HTTP 403 `ACCOUNT_SUSPENDED`.

---

## 7. Transparent Disclosure of Known Security Limitations

In the interest of rigorous engineering integrity and portfolio transparency, the following design boundaries are documented:

1. **At-Rest Database Encryption for KYC Documents**:
   - *Current State*: KYC numbers are stored unencrypted in the MySQL `members` table (protected by database user permissions and network isolation).
   - *Production Recommendation*: Multi-tenant enterprise deployments should implement AES-256-GCM application-level column encryption for `id_proof_number` fields.
2. **In-Memory Rate Limiting**:
   - *Current State*: Rate limiting uses an in-memory sliding window limiter.
   - *Production Recommendation*: Clustered multi-instance deployments require a centralized Redis-backed store (`ioredis`) for unified distributed rate limiting.
3. **Simulated Payment Gateway**:
   - *Current State*: Rent payments record direct financial transactions (`CASH`, `UPI`, `BANK_TRANSFER`) as logged by managers or residents.
   - *Production Recommendation*: Integration with Razorpay or Stripe webhooks for programmatic cryptographic signature verification (`X-Razorpay-Signature`).
4. **Complaint Timeline Visibility**:
   - *Current State*: Updates in `complaint_updates` are visible along the shared timeline to both residents and staff; no private staff-whisper flag currently exists.
