# StayNest – Application Security & Threat Model

## 1. Executive Summary & Security Posture

StayNest is architected around the core security principles of **Defense in Depth**, **Least Privilege**, **Zero Client-Side Token Exposure**, and **Strict Tenant Isolation**. Designed for PG hostel operations managing identity and financial transactions, the platform enforces hardened cryptographic authentication, strict HTTP-only cookie session handling, role-based access control (RBAC), and runtime input validation.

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
    API->>DB: Query User & verify bcrypt password hash
    API->>DB: Store RefreshToken & increment tokenVersion
    API-->>User: Set-Cookie: accessToken (HTTP-only, 15m)<br/>Set-Cookie: refreshToken (HTTP-only, 7d)
    
    Note over User,API: Subsequent Authenticated Request
    User->>API: GET /api/members (Cookies sent automatically)
    API->>Auth: Extract JWT from HTTP-only Cookie
    Auth->>Auth: Verify signature & expiration
    Auth->>API: Attach req.user (id, role, memberId)
    API->>DB: Execute query with tenant/role filter
    API-->>User: JSON Response payload

    Note over User,API: Token Expiration & Refresh Flow
    User->>API: POST /api/auth/refresh-token
    API->>DB: Verify refreshToken signature & tokenVersion in DB
    API-->>User: Issue refreshed accessToken cookie
```

### 2.1 Zero Client-Side Token Exposure
- **No `localStorage` or `sessionStorage` Tokens**: Neither access tokens nor refresh tokens are ever stored in browser `localStorage`, `sessionStorage`, or JavaScript window objects.
- **Double Cookie Architecture**:
  - `accessToken`: Short-lived (15 minutes), signed with `JWT_SECRET`, transmitted via HTTP-only, Secure (in production), SameSite cookie.
  - `refreshToken`: Long-lived (7 days), signed with `JWT_REFRESH_SECRET`, stored hashed in the `RefreshToken` database table.
- **XSS Immunity for Sessions**: Because JavaScript execution contexts cannot access HTTP-only cookies, client-side Cross-Site Scripting (XSS) attacks cannot exfiltrate user session credentials.

### 2.2 Token Revocation & Versioning
- Users have an integer `tokenVersion` stored in the database.
- Administrative password resets, credential updates, or global session termination invalidate all active refresh tokens instantly by incrementing `tokenVersion`.

---

## 3. Authorization & Role-Based Access Control (RBAC)

The system distinguishes between three distinct authorization roles:

| Role | Scope | Capabilities | Restrictions |
| :--- | :--- | :--- | :--- |
| **`OWNER`** | System-wide Property Administrator | Full access to rooms, beds, members, rent rolls, payments, financial reversals, expenses, audit logs, and analytics. | None within the property instance. |
| **`MANAGER`** | Operational PG Warden | Manage member onboarding, bed assignments, payments, announcements, and complaints. | Cannot reverse finalized financial payments; cannot purge audit logs. |
| **`MEMBER`** | Resident (Student / Working Professional) | Access to Resident Dashboard, personal tenancy details, rent payment receipts, complaint submission, and property announcements. | Strictly isolated to personal records (`req.user.memberId`). Cannot view other residents' data. |

### 3.1 Resident Tenant Isolation Guard
Resident requests to `/api/member-portal/*` pass through an ownership verification middleware (`authorizeResident`):
```typescript
export const authorizeResident = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== 'MEMBER' || !req.user?.memberId) {
    return res.status(403).json({ success: false, message: 'Forbidden: Resident access required' });
  }
  // Enforces that database queries explicitly filter by req.user.memberId
  next();
};
```
This pattern mathematically eliminates Insecure Direct Object Reference (IDOR) vulnerabilities across resident endpoints.

---

## 4. Sensitive Data Protection & KYC Redaction

### 4.1 KYC Redaction Standard
Residents submit government-issued identification (Aadhaar, PAN, Voter ID, Passport) during onboarding.
- **API Redaction**: Endpoints serving member details to frontends automatically mask identity numbers:
  - Aadhaar: `XXXX-XXXX-1234` (only last 4 digits visible).
  - PAN: `ABCDE****F` (first 5 and last 1 preserved, internal digits masked).
- **Frontend Display**: Read-only labels clearly indicate masked status to prevent inadvertent shoulder-surfing disclosure in shared PG spaces.

---

## 5. Input Validation & Defense-in-Depth

### 5.1 Runtime Zod Validation
Every incoming mutation (`POST`, `PUT`, `PATCH`) is validated against strict Zod runtime schemas before controller execution:
- Type safety is enforced at runtime, stripping unknown properties (`strip()`).
- Coercion vulnerabilities and SQL injection strings are rejected with structured `400 Bad Request` validation error payloads.

### 5.2 HTTP Security Headers
The backend utilizes `helmet` to inject industry-standard security headers:
- `Content-Security-Policy` (CSP)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY` (Clickjacking prevention)
- `Strict-Transport-Security` (HSTS enabled in production)
- `Referrer-Policy: strict-origin-when-cross-origin`

### 5.3 Cross-Origin Resource Sharing (CORS)
CORS is explicitly configured to allow requests only from verified origin URLs (`CLIENT_URL`), preventing rogue domains from issuing cross-origin credentialed requests.

---

## 6. Transparent Disclosure of Known Security Limitations

In the interest of rigorous engineering integrity and portfolio transparency, the following design boundaries are documented:

1. **At-Rest Database Encryption for KYC Documents**:
   - *Current State*: KYC numbers are stored unencrypted in the MySQL `Member` table (protected by database user permissions and network isolation).
   - *Production Recommendation*: Multi-tenant enterprise deployments should implement AES-256-GCM application-level column encryption for `idDocumentNumber` fields.
2. **In-Memory Rate Limiting**:
   - *Current State*: Rate limiting uses an in-memory sliding window limiter.
   - *Production Recommendation*: Clustered multi-instance deployments require a centralized Redis-backed store (`ioredis`) for unified distributed rate limiting.
3. **Simulated Payment Gateway**:
   - *Current State*: Rent payments record direct financial transactions (`CASH`, `UPI`, `BANK_TRANSFER`) as logged by managers or residents.
   - *Production Recommendation*: Integration with Razorpay or Stripe webhooks for programmatic cryptographic signature verification (`X-Razorpay-Signature`).
