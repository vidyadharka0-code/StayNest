# StayNest – Known Technical Limitations & Design Decisions

## 1. Architectural Scope & Target Market

StayNest is intentionally engineered as an **institutional-grade, single-property PG (Paying Guest) Management System** tailored to the urban residential market in **Bengaluru, Karnataka, India**. 

The application architecture prioritizes depth of operational precision, financial immutability, transactional atomicity, and rock-solid reliability for a single physical property rather than multi-tenant enterprise sprawl.

The architectural boundaries and design trade-offs documented below reflect intentional engineering choices and opportunities for future enterprise expansion.

---

## 2. Inventory & Multi-Tenancy Scope

- **Single Physical Property Scope**:
  - *Current State*: The platform manages 1 physical property (`StayNest PG`) featuring 4 residential floors, 36 rooms, and 128 beds. The database schema accommodates multi-property tables (`Property` table foreign keys exist on `Room`), but the business tier and UI dashboards are configured for single-property governance.
  - *Future Roadmap*: Multi-property franchise architecture with property selector dropdowns, cross-property staff assignments, and consolidated corporate reporting.

---

## 3. Financial & Payment Processing

- **Simulated Payment Gateway & Offline Reconciliation**:
  - *Current State*: Payments are recorded directly by administrators or submitted by residents as offline financial settlements (`CASH`, `UPI`, `BANK_TRANSFER`) with transaction references. Receipts are rendered and printable directly within the browser client.
  - *Design Rationale*: Over 85% of Bengaluru PG hostel rent collections occur via direct UPI QR code transfers (Google Pay, PhonePe, Paytm) or bank NEFT/IMPS transfers to avoid payment gateway convenience fees (1.8%–2.5%).
  - *Future Roadmap*: Direct integration with Razorpay/Cashfree Webhooks with cryptographic signature validation (`X-Razorpay-Signature`) and server-side PDF stream generation (`pdfkit`).

- **Payment Reversals Instead of Deletions**:
  - *Current State*: Erroneously recorded payments cannot be hard-deleted. They are marked `isReversed: true` with mandatory audit justifications, recalculating balances atomically. This is an intentional financial ledger invariant, not a missing delete button.

---

## 4. KYC & Data Privacy

- **KYC Storage & Column Encryption**:
  - *Current State*: Resident identity numbers (Aadhaar, PAN, Passport) are stored as plaintext columns in the MySQL database, protected by database access credentials, VPC network policies, and automatic API-tier masking (`XXXX-XXXX-1234`).
  - *Future Roadmap*: Application-level column encryption using AES-256-GCM before persistence, combined with automated document OCR verification via DigiLocker APIs.

---

## 5. Communications & Realtime Updates

- **Notification Infrastructure**:
  - *Current State*: Resident announcements, rent dues, and complaint status updates are retrieved via authenticated REST API polling and on-demand cache invalidation.
  - *Design Rationale*: REST polling ensures predictable server memory footprint on single-node instances without requiring continuous persistent WebSocket connection management.
  - *Future Roadmap*: WebSocket (`Socket.io`) or Server-Sent Events (SSE) gateway for instantaneous push notifications, accompanied by Twilio/WhatsApp Business API SMS alerts for overdue rent reminders.

---

## 6. Infrastructure & Scalability

- **In-Memory Rate Limiting**:
  - *Current State*: API rate limiting utilizes an in-memory token bucket algorithm suitable for single-process Node.js deployments.
  - *Production Recommendation*: Multi-instance load-balanced deployments behind Nginx or AWS ALB should swap to a centralized Redis (`ioredis`) backend to coordinate rate limits across cluster nodes.

- **Complaint Collaboration Visibility**:
  - *Current State*: All manager and resident comments posted to complaint tickets are visible to both parties along the shared timeline.
  - *Future Roadmap*: Private internal staff notes with role-gated visibility for internal facility coordination.
