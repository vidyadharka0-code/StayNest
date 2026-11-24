# StayNest – Phase 6B: Payment Management & Financial Transaction System API Specification

This document provides complete documentation for the Payment Management APIs, ACID transaction workflows, idempotency protection, concurrency safeguards, payment reversals, and PDF receipt generation implemented in Phase 6B.

---

## 1. Overview & Architecture

StayNest is designed for a single-property PG in Bengaluru (36 rooms, 128 beds across 4 floors).
Phase 6B introduces the financial transaction engine that settles monthly rent records (`rent_records`) created in Phase 6A:

- **Strict ACID Transactions:** Payment recording and rent balance updates execute in a single interactive transaction (`prisma.$transaction`).
- **Pessimistic Concurrency Defense:** MySQL InnoDB row-level locking (`SELECT ... FOR UPDATE`) prevents double spending, balance calculation races, and overpayments.
- **Idempotency Protection:** Enforces `Idempotency-Key` headers coupled with a SHA-256 payload hash and database-level unique constraint (`uq_payments_idempotency_key`) to eliminate duplicate transactions from retries or double-clicks.
- **Exact Decimal Arithmetic:** All calculations use `Prisma.Decimal` and MySQL `DECIMAL(10, 2)`. JavaScript floating-point arithmetic is never used.
- **Non-Destructive Reversals:** Payment cancellation never deletes records; it marks the transaction as reversed, records an audit log (timestamp, reason, user ID), restores the rent balance and status, and excludes reversed payments from financial metrics.
- **Official PDF Receipts:** On-the-fly downloadable A4 PDF receipts rendered via `pdfkit`.

---

## 2. Business Rules & Financial Invariants

### 2.1 Supported Payment Methods
Supported methods defined in `PaymentMethod` enum:
- `CASH`: Cash collection. Transaction reference is optional.
- `UPI`: Google Pay, PhonePe, Paytm, BHIM, etc. Stores transaction reference/UTR.
- `BANK_TRANSFER`: NEFT, IMPS, RTGS. Stores bank reference number.
- `CARD`: Debit/Credit card. Stores terminal/transaction reference.
- `CHEQUE`: Cheque collection. Stores cheque number.
- `OTHER`: Any other offline/special payment method.

*Security Guarantee:* StayNest strictly stores transaction references only. It never stores card numbers, CVVs, PINs, or banking passwords.

### 2.2 Payment Amount & Precision
- Amount must be strictly greater than zero (`> 0.00`).
- Maximum of 2 decimal places. Values with excess decimals (e.g. `1500.123`) are rejected with `400 Bad Request`.
- Calculations are exact: `balance = totalDue - amountPaid`.

### 2.3 Partial Payments & Status Transitions
Multiple payments are permitted against a single rent record until settled:

| Condition | Rent Record Status | Description |
| :--- | :--- | :--- |
| `amountPaid == 0` (before due date) | `PENDING` | Unpaid rent bill prior to due date |
| `amountPaid == 0` (after due date) | `OVERDUE` | Unpaid rent bill past due date |
| `0 < amountPaid < totalDue` | `PARTIALLY_PAID` | Partial payment received, balance remaining |
| `amountPaid >= totalDue` | `PAID` | Rent fully settled |

*Rule:* A fully settled rent record (`status === 'PAID'`) can never become `OVERDUE`.

### 2.4 Overpayment Prevention
- A payment cannot exceed the outstanding balance:
  `attemptedAmount <= (totalDue - amountPaid)`.
- If `attemptedAmount > balance`, the request is rejected with `409 Conflict` (`PAYMENT_EXCEEDS_BALANCE`).
- If the rent record is already settled (`balance <= 0`), the request is rejected with `409 Conflict` (`RENT_ALREADY_SETTLED`).

### 2.5 Idempotency Protection
- Header: `Idempotency-Key: <unique-client-key>` (8–100 chars: alphanumerics, hyphens, colons, underscores).
- Payload Hash: SHA-256 hash of `{ rentRecordId, amount, paymentMethod, transactionReference, paymentDate }`.
- Replaying the identical key with the identical payload returns `200 OK` and the cached payment result without creating another record.
- Reusing an existing key with a different payload is rejected with `409 Conflict` (`IDEMPOTENCY_KEY_CONFLICT`).

---

## 3. Database Schema

### 3.1 Model: `Payment` (`payments`)
```prisma
model Payment {
  id                   Int           @id @default(autoincrement())
  rentRecordId         Int           @map("rent_record_id")
  memberId             Int           @map("member_id")
  amount               Decimal       @db.Decimal(10, 2)
  paymentDate          DateTime      @map("payment_date") @db.Date
  paymentMethod        PaymentMethod @map("payment_method")
  transactionReference String?       @map("transaction_reference") @db.VarChar(100)
  recordedByUserId     Int           @map("recorded_by_user_id")
  notes                String?       @db.Text
  idempotencyKey       String?       @unique(map: "uq_payments_idempotency_key") @map("idempotency_key") @db.VarChar(100)
  requestHash          String?       @map("request_hash") @db.VarChar(64)
  isReversed           Boolean       @default(false) @map("is_reversed")
  reversedAt           DateTime?     @map("reversed_at")
  reversalReason       String?       @map("reversal_reason") @db.VarChar(255)
  reversedByUserId     Int?          @map("reversed_by_user_id")
  createdAt            DateTime      @default(now()) @map("created_at")
  updatedAt            DateTime      @updatedAt @map("updated_at")

  rentRecord RentRecord @relation(fields: [rentRecordId], references: [id], onDelete: Restrict)
  member     Member     @relation(fields: [memberId], references: [id], onDelete: Restrict)
  recordedBy User       @relation("UserPayments", fields: [recordedByUserId], references: [id], onDelete: Restrict)
  reversedBy User?      @relation("UserReversals", fields: [reversedByUserId], references: [id], onDelete: Restrict)

  @@index([rentRecordId], map: "idx_payments_rent_record")
  @@index([memberId], map: "idx_payments_member")
  @@index([paymentDate], map: "idx_payments_date")
  @@index([paymentMethod], map: "idx_payments_method")
  @@index([transactionReference], map: "idx_payments_reference")
  @@index([isReversed], map: "idx_payments_is_reversed")
  @@map("payments")
}
```

---

## 4. API Endpoints

All payment endpoints require owner authentication (`UserRole.OWNER`).

```
Base URL: /api/payments
```

| Method | Endpoint | Description | Status Code |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/payments` | Record a full or partial rent payment | `201 Created` / `200 OK` |
| `GET` | `/api/payments` | List payments with filters & pagination | `200 OK` |
| `GET` | `/api/payments/summary` | Aggregate payment collections | `200 OK` |
| `GET` | `/api/payments/:paymentId` | Retrieve payment details | `200 OK` |
| `POST` | `/api/payments/:paymentId/reverse` | Reverse a payment with audit logging | `200 OK` |
| `GET` | `/api/payments/:paymentId/receipt` | Download PDF receipt | `200 OK` (`application/pdf`) |
| `GET` | `/api/rent/:rentId/payments` | Chronological payment history for rent | `200 OK` |
| `GET` | `/api/members/:memberId/payments` | Payment history for specific member | `200 OK` |

---

### 4.1 Record a Payment

**`POST /api/payments`**

#### Headers
```http
Content-Type: application/json
Idempotency-Key: idemp-client-generated-key-001
Cookie: staynest_token=<jwt_cookie>
```

#### Request Body
```json
{
  "rentRecordId": 1,
  "amount": 3000.00,
  "paymentMethod": "UPI",
  "transactionReference": "UPI-REF-20261124-001",
  "paymentDate": "2026-11-24",
  "notes": "November rent partial installment"
}
```

#### Response (`201 Created`)
```json
{
  "success": true,
  "message": "Payment recorded successfully",
  "data": {
    "id": 1,
    "paymentId": 1,
    "rentRecordId": 1,
    "memberId": 1,
    "amount": 3000,
    "paymentMethod": "UPI",
    "transactionReference": "UPI-REF-20261124-001",
    "paymentDate": "2026-11-24",
    "totalDue": 8000,
    "amountPaid": 3000,
    "balance": 5000,
    "rentStatus": "PARTIALLY_PAID",
    "notes": "November rent partial installment",
    "isReversed": false,
    "createdAt": "2026-11-24T18:03:31.900Z"
  },
  "timestamp": "2026-11-24T18:03:31.905Z"
}
```

---

### 4.2 Reverse a Payment

**`POST /api/payments/:paymentId/reverse`**

#### Request Body
```json
{
  "reason": "Incorrect transaction reference logged",
  "notes": "Corrected by owner"
}
```

#### Response (`200 OK`)
```json
{
  "success": true,
  "message": "Payment reversed successfully",
  "data": {
    "payment": {
      "id": 1,
      "isReversed": true,
      "reversedAt": "2026-11-24T18:08:56.780Z",
      "reversalReason": "Incorrect transaction reference logged"
    },
    "reversal": {
      "paymentId": 1,
      "reversedAt": "2026-11-24T18:08:56.780Z",
      "reversalReason": "Incorrect transaction reference logged",
      "reversedByUserId": 1,
      "previousAmountPaid": 8000,
      "newAmountPaid": 5000,
      "totalDue": 8000,
      "remainingBalance": 3000,
      "revisedRentStatus": "PARTIALLY_PAID"
    }
  },
  "timestamp": "2026-11-24T18:08:56.785Z"
}
```

---

### 4.3 Download Payment Receipt

**`GET /api/payments/:paymentId/receipt`**

#### Response Headers
```http
Content-Type: application/pdf
Content-Disposition: attachment; filename="StayNest_Receipt_SN-RCP-000001.pdf"
```

#### Visual Features
- Clean printable A4 layout with navy `#1E293B` header and light borders.
- Tenant name, masked contact, room & bed numbers, billing period.
- Breakdown table: Base rent, payment method, reference number, amount paid, and remaining balance.
- Active status badge (`PAID` in green, `PARTIALLY_PAID` in amber).
- If the payment was reversed, renders a prominent red `REVERSED / CANCELLED` watermark banner and audit notice.

---

### 4.4 Payment Summary

**`GET /api/payments/summary`**

#### Query Parameters
- `billingMonth`, `billingYear`
- `startDate`, `endDate`
- `paymentMethod`

#### Response (`200 OK`)
```json
{
  "success": true,
  "message": "Payment summary retrieved successfully",
  "data": {
    "totalCollected": 15000,
    "paymentCount": 4,
    "cashCollection": 3000,
    "upiCollection": 4000,
    "bankTransferCollection": 8000,
    "cardCollection": 0,
    "chequeCollection": 0,
    "otherCollection": 0,
    "collectionsByMethod": [
      { "method": "CASH", "amount": 3000, "count": 1 },
      { "method": "UPI", "amount": 4000, "count": 2 },
      { "method": "BANK_TRANSFER", "amount": 8000, "count": 1 }
    ],
    "collectionsByDate": [
      { "date": "2026-11-24", "totalAmount": 15000, "count": 4 }
    ]
  },
  "timestamp": "2026-11-24T18:08:56.800Z"
}
```
*Financial Invariant:* Reversed payments are strictly excluded from all `totalCollected` calculations.

---

## 5. Domain Error Codes

| Error Code | HTTP Status | Description |
| :--- | :--- | :--- |
| `RENT_RECORD_NOT_FOUND` | `404 Not Found` | Target rent record ID does not exist |
| `PAYMENT_NOT_FOUND` | `404 Not Found` | Payment ID does not exist |
| `PAYMENT_EXCEEDS_BALANCE` | `409 Conflict` | Attempted payment exceeds outstanding balance |
| `RENT_ALREADY_SETTLED` | `409 Conflict` | Target rent record is already fully paid |
| `IDEMPOTENCY_KEY_CONFLICT` | `409 Conflict` | Idempotency key reused with mismatched payload |
| `INVALID_IDEMPOTENCY_KEY` | `400 Bad Request` | Idempotency key length or format invalid |
| `PAYMENT_ALREADY_REVERSED` | `400 Bad Request` | Target payment has already been reversed |
| `VALIDATION_ERROR` | `400 Bad Request` | Invalid payload, negative amount, or invalid method |
| `AUTH_REQUIRED` | `401 Unauthorized` | Missing or invalid authentication token |
