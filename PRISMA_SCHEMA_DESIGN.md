# StayNest – Prisma Schema & ORM Architecture Specification

**ORM:** Prisma ORM  
**Provider:** `mysql`  
**Database URL Reference:** `env("DATABASE_URL")`  

---

## 1. Complete Proposed `schema.prisma`

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// ==========================================
// ENUMS
// ==========================================

enum UserRole {
  OWNER
  MANAGER
  STAFF
}

enum BedStatus {
  AVAILABLE
  OCCUPIED
  MAINTENANCE
}

enum MemberStatus {
  ACTIVE
  INACTIVE
}

enum AssignmentStatus {
  ACTIVE
  TERMINATED
}

enum RentStatus {
  PENDING
  PARTIALLY_PAID
  PAID
  OVERDUE
}

enum PaymentMethod {
  CASH
  UPI
  BANK_TRANSFER
}

enum ComplaintCategory {
  ELECTRICAL
  PLUMBING
  WIFI
  CLEANING
  CARPENTRY
  FOOD
  OTHER
}

enum ComplaintPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

enum ComplaintStatus {
  OPEN
  IN_PROGRESS
  RESOLVED
  CLOSED
}

enum AnnouncementPriority {
  NORMAL
  IMPORTANT
  CRITICAL
}

enum NotificationType {
  RENT_DUE
  PAYMENT_RECEIVED
  NEW_COMPLAINT
  MAINTENANCE_ALERT
  GENERAL
}

// ==========================================
// MODELS
// ==========================================

model User {
  id            Int             @id @default(autoincrement())
  name          String          @db.VarChar(100)
  email         String          @unique @db.VarChar(191)
  passwordHash  String          @map("password_hash") @db.VarChar(255)
  phone         String          @unique @db.VarChar(20)
  role          UserRole        @default(OWNER)
  isActive      Boolean         @default(true) @map("is_active")
  createdAt     DateTime        @default(now()) @map("created_at")
  updatedAt     DateTime        @updatedAt @map("updated_at")

  // Relations
  recordedPayments  Payment[]         @relation("UserPayments")
  complaintUpdates  ComplaintUpdate[] @relation("UserComplaintUpdates")
  announcements     Announcement[]    @relation("UserAnnouncements")
  notifications     Notification[]    @relation("UserNotifications")

  @@map("users")
  @@index([email], map: "idx_users_email")
  @@index([role], map: "idx_users_role")
}

model Property {
  id           Int            @id @default(autoincrement())
  name         String         @db.VarChar(150)
  address      String         @db.VarChar(255)
  city         String         @default("Bengaluru") @db.VarChar(100)
  state        String         @default("Karnataka") @db.VarChar(100)
  pincode      String         @db.VarChar(10)
  contactPhone String         @map("contact_phone") @db.VarChar(20)
  contactEmail String         @map("contact_email") @db.VarChar(191)
  rules        String?        @db.Text
  createdAt    DateTime       @default(now()) @map("created_at")
  updatedAt    DateTime       @updatedAt @map("updated_at")

  // Relations
  floors        Floor[]
  announcements Announcement[]

  @@map("properties")
}

model Floor {
  id          Int       @id @default(autoincrement())
  propertyId  Int       @map("property_id")
  floorNumber Int       @map("floor_number")
  name        String    @db.VarChar(50)
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")

  // Relations
  property Property @relation(fields: [propertyId], references: [id], onDelete: Restrict)
  rooms    Room[]

  @@unique([propertyId, floorNumber], map: "uq_property_floor")
  @@map("floors")
}

model RoomType {
  id                 Int      @id @default(autoincrement())
  name               String   @db.VarChar(50)
  sharingType        Int      @unique @map("sharing_type")
  defaultMonthlyRent Decimal  @map("default_monthly_rent") @db.Decimal(10, 2)
  description        String?  @db.Text
  createdAt          DateTime @default(now()) @map("created_at")
  updatedAt          DateTime @updatedAt @map("updated_at")

  // Relations
  rooms Room[]

  @@map("room_types")
}

model Room {
  id         Int       @id @default(autoincrement())
  floorId    Int       @map("floor_id")
  roomTypeId Int       @map("room_type_id")
  roomNumber String    @unique @map("room_number") @db.VarChar(10)
  capacity   Int
  createdAt  DateTime  @default(now()) @map("created_at")
  updatedAt  DateTime  @updatedAt @map("updated_at")

  // Relations
  floor      Floor      @relation(fields: [floorId], references: [id], onDelete: Restrict)
  roomType   RoomType   @relation(fields: [roomTypeId], references: [id], onDelete: Restrict)
  beds       Bed[]
  complaints Complaint[]

  @@map("rooms")
  @@index([floorId], map: "idx_rooms_floor")
  @@index([roomTypeId], map: "idx_rooms_room_type")
}

model Bed {
  id        Int       @id @default(autoincrement())
  roomId    Int       @map("room_id")
  bedNumber String    @map("bed_number") @db.VarChar(5)
  bedCode   String    @unique @map("bed_code") @db.VarChar(20)
  status    BedStatus @default(AVAILABLE)
  createdAt DateTime  @default(now()) @map("created_at")
  updatedAt DateTime  @updatedAt @map("updated_at")

  // Relations
  room        Room            @relation(fields: [roomId], references: [id], onDelete: Restrict)
  assignments BedAssignment[]

  @@unique([roomId, bedNumber], map: "uq_room_bed")
  @@map("beds")
  @@index([status], map: "idx_beds_status")
}

model Member {
  id                       Int          @id @default(autoincrement())
  fullName                 String       @map("full_name") @db.VarChar(150)
  phone                    String       @unique @db.VarChar(20)
  email                    String?      @db.VarChar(191)
  idProofType              String       @default("Aadhaar") @map("id_proof_type") @db.VarChar(50)
  idProofNumber            String       @map("id_proof_number") @db.VarChar(50)
  emergencyContactName     String       @map("emergency_contact_name") @db.VarChar(150)
  emergencyContactRelation String       @map("emergency_contact_relation") @db.VarChar(50)
  emergencyContactPhone    String       @map("emergency_contact_phone") @db.VarChar(20)
  status                   MemberStatus @default(ACTIVE)
  createdAt                DateTime     @default(now()) @map("created_at")
  updatedAt                DateTime     @updatedAt @map("updated_at")

  // Relations
  assignments BedAssignment[]
  rentRecords RentRecord[]
  payments    Payment[]
  complaints  Complaint[]

  @@map("members")
  @@index([phone], map: "idx_members_phone")
  @@index([status], map: "idx_members_status")
}

model BedAssignment {
  id                Int              @id @default(autoincrement())
  bedId             Int              @map("bed_id")
  memberId          Int              @map("member_id")
  startDate         DateTime         @map("start_date") @db.Date
  endDate           DateTime?        @map("end_date") @db.Date
  agreedMonthlyRent Decimal          @map("agreed_monthly_rent") @db.Decimal(10, 2)
  securityDeposit   Decimal          @default(0.00) @map("security_deposit") @db.Decimal(10, 2)
  rentDueDay        Int              @default(5) @map("rent_due_day")
  status            AssignmentStatus @default(ACTIVE)
  notes             String?          @db.Text
  createdAt         DateTime         @default(now()) @map("created_at")
  updatedAt         DateTime         @updatedAt @map("updated_at")

  // Relations
  bed         Bed          @relation(fields: [bedId], references: [id], onDelete: Restrict)
  member      Member       @relation(fields: [memberId], references: [id], onDelete: Restrict)
  rentRecords RentRecord[]

  @@map("bed_assignments")
  @@index([bedId], map: "idx_assignment_bed")
  @@index([memberId], map: "idx_assignment_member")
  @@index([status], map: "idx_assignment_status")
}

model RentRecord {
  id              Int        @id @default(autoincrement())
  memberId        Int        @map("member_id")
  bedAssignmentId Int        @map("bed_assignment_id")
  billingPeriod   String     @map("billing_period") @db.VarChar(7) // Format: "YYYY-MM"
  dueDate         DateTime   @map("due_date") @db.Date
  baseRent        Decimal    @map("base_rent") @db.Decimal(10, 2)
  penaltyAmount   Decimal    @default(0.00) @map("penalty_amount") @db.Decimal(10, 2)
  discountAmount  Decimal    @default(0.00) @map("discount_amount") @db.Decimal(10, 2)
  totalDue        Decimal    @map("total_due") @db.Decimal(10, 2)
  amountPaid      Decimal    @default(0.00) @map("amount_paid") @db.Decimal(10, 2)
  status          RentStatus @default(PENDING)
  createdAt       DateTime   @default(now()) @map("created_at")
  updatedAt       DateTime   @updatedAt @map("updated_at")

  // Relations
  member        Member        @relation(fields: [memberId], references: [id], onDelete: Restrict)
  bedAssignment BedAssignment @relation(fields: [bedAssignmentId], references: [id], onDelete: Restrict)
  payments      Payment[]

  @@unique([memberId, billingPeriod], map: "uq_member_billing_period")
  @@map("rent_records")
  @@index([status], map: "idx_rent_status")
  @@index([billingPeriod], map: "idx_rent_billing_period")
}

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
  createdAt            DateTime      @default(now()) @map("created_at")
  updatedAt            DateTime      @updatedAt @map("updated_at")

  // Relations
  rentRecord RentRecord @relation(fields: [rentRecordId], references: [id], onDelete: Restrict)
  member     Member     @relation(fields: [memberId], references: [id], onDelete: Restrict)
  recordedBy User       @relation("UserPayments", fields: [recordedByUserId], references: [id], onDelete: Restrict)

  @@map("payments")
  @@index([rentRecordId], map: "idx_payments_rent_record")
  @@index([memberId], map: "idx_payments_member")
  @@index([paymentDate], map: "idx_payments_date")
}

model Complaint {
  id          Int               @id @default(autoincrement())
  memberId    Int               @map("member_id")
  roomId      Int               @map("room_id")
  title       String            @db.VarChar(150)
  description String            @db.Text
  category    ComplaintCategory
  priority    ComplaintPriority @default(MEDIUM)
  status      ComplaintStatus   @default(OPEN)
  resolvedAt  DateTime?         @map("resolved_at")
  createdAt   DateTime          @default(now()) @map("created_at")
  updatedAt   DateTime          @updatedAt @map("updated_at")

  // Relations
  member  Member            @relation(fields: [memberId], references: [id], onDelete: Restrict)
  room    Room              @relation(fields: [roomId], references: [id], onDelete: Restrict)
  updates ComplaintUpdate[]

  @@map("complaints")
  @@index([status], map: "idx_complaints_status")
  @@index([memberId], map: "idx_complaints_member")
  @@index([roomId], map: "idx_complaints_room")
}

model ComplaintUpdate {
  id               Int              @id @default(autoincrement())
  complaintId      Int              @map("complaint_id")
  authorUserId     Int              @map("author_user_id")
  comment          String           @db.Text
  statusTransition ComplaintStatus? @map("status_transition")
  createdAt        DateTime         @default(now()) @map("created_at")

  // Relations
  complaint Complaint @relation(fields: [complaintId], references: [id], onDelete: Cascade)
  author    User      @relation("UserComplaintUpdates", fields: [authorUserId], references: [id], onDelete: Restrict)

  @@map("complaint_updates")
  @@index([complaintId], map: "idx_updates_complaint")
}

model Announcement {
  id           Int                  @id @default(autoincrement())
  propertyId   Int                  @map("property_id")
  authorUserId Int                  @map("author_user_id")
  title        String               @db.VarChar(200)
  content      String               @db.Text
  priority     AnnouncementPriority @default(NORMAL)
  expiresAt    DateTime?            @map("expires_at") @db.Date
  createdAt    DateTime             @default(now()) @map("created_at")
  updatedAt    DateTime             @updatedAt @map("updated_at")

  // Relations
  property Property @relation(fields: [propertyId], references: [id], onDelete: Restrict)
  author   User     @relation("UserAnnouncements", fields: [authorUserId], references: [id], onDelete: Restrict)

  @@map("announcements")
  @@index([propertyId], map: "idx_announcements_property")
  @@index([priority], map: "idx_announcements_priority")
}

model Notification {
  id        Int              @id @default(autoincrement())
  userId    Int              @map("user_id")
  title     String           @db.VarChar(150)
  message   String           @db.Text
  type      NotificationType
  isRead    Boolean          @default(false) @map("is_read")
  actionUrl String?          @map("action_url") @db.VarChar(255)
  createdAt DateTime         @default(now()) @map("created_at")

  // Relations
  user User @relation("UserNotifications", fields: [userId], references: [id], onDelete: Cascade)

  @@map("notifications")
  @@index([userId, isRead], map: "idx_notifications_user_read")
}
```

---

## 2. Active Assignment Uniqueness Enforcement in MySQL & Prisma

### The Challenge
A physical bed can have dozens of past occupants across months and years. Similarly, a member who previously left StayNest might return months later and obtain a new assignment. Therefore, a naive unique index `@@unique([bedId])` or `@@unique([memberId])` would forbid recording historical stays.

### The Solution: Generated Virtual Columns with Unique Constraints
In MySQL 8.0, we execute the following migration SQL alongside the Prisma schema:

```sql
-- Enforce at most 1 active assignment per bed
ALTER TABLE `bed_assignments` 
  ADD COLUMN `active_bed_id` INT GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `bed_id`, NULL)) STORED,
  ADD CONSTRAINT `uq_active_bed` UNIQUE (`active_bed_id`);

-- Enforce at most 1 active assignment per member
ALTER TABLE `bed_assignments` 
  ADD COLUMN `active_member_id` INT GENERATED ALWAYS AS (IF(`status` = 'ACTIVE', `member_id`, NULL)) STORED,
  ADD CONSTRAINT `uq_active_member` UNIQUE (`active_member_id`);
```

### Why This Works Under MySQL InnoDB
* When `status = 'ACTIVE'`, `active_bed_id` contains the integer `bed_id`. If another active row is inserted for that bed, MySQL rejects it immediately with:
  `ERROR 1062 (23000): Duplicate entry 'X' for key 'bed_assignments.uq_active_bed'`
* When `status = 'TERMINATED'`, `active_bed_id` is `NULL`.
* According to the SQL Standard and MySQL InnoDB implementation, **unique constraints treat `NULL` as distinct**. Therefore, an unlimited number of terminated assignment rows can coexist for the same `bed_id` and `member_id` without collision.

---

## 3. Transaction Safety for Bed Assignments (Prisma Implementation)

To protect against race conditions where two simultaneous owner sessions attempt to check a member into the same bed, StayNest utilizes **Prisma Interactive Transactions** (`prisma.$transaction`) with pessimistic row locking.

```typescript
import { PrismaClient, BedStatus, AssignmentStatus } from "@prisma/client";

const prisma = new PrismaClient();

interface AssignBedParams {
  bedId: number;
  memberId: number;
  startDate: Date;
  agreedMonthlyRent: number;
  securityDeposit: number;
  rentDueDay?: number;
  notes?: string;
}

export async function assignMemberToBedSafely(params: AssignBedParams) {
  return await prisma.$transaction(async (tx) => {
    // 1. Acquire pessimistic lock on the target bed record
    // Raw SQL executes inside transaction to acquire row lock
    const lockedBeds = await tx.$queryRaw<Array<{ id: number; status: BedStatus }>>`
      SELECT id, status FROM beds WHERE id = ${params.bedId} FOR UPDATE
    `;

    if (lockedBeds.length === 0) {
      throw new Error("Bed not found.");
    }

    const targetBed = lockedBeds[0];
    if (targetBed.status !== BedStatus.AVAILABLE) {
      throw new Error(`Bed is no longer available (Current status: ${targetBed.status}).`);
    }

    // 2. Verify member does not already hold an ACTIVE assignment
    const existingActiveAssignment = await tx.bedAssignment.findFirst({
      where: {
        memberId: params.memberId,
        status: AssignmentStatus.ACTIVE,
      },
    });

    if (existingActiveAssignment) {
      throw new Error("Member already has an active bed assignment in this PG.");
    }

    // 3. Mark bed status as OCCUPIED
    await tx.bed.update({
      where: { id: params.bedId },
      data: { status: BedStatus.OCCUPIED },
    });

    // 4. Create the new bed assignment record
    const assignment = await tx.bedAssignment.create({
      data: {
        bedId: params.bedId,
        memberId: params.memberId,
        startDate: params.startDate,
        agreedMonthlyRent: params.agreedMonthlyRent,
        securityDeposit: params.securityDeposit,
        rentDueDay: params.rentDueDay ?? 5,
        status: AssignmentStatus.ACTIVE,
        notes: params.notes,
      },
    });

    return assignment;
  }, {
    timeout: 10000, // 10 second transaction timeout
    isolationLevel: "ReadCommitted",
  });
}
```

---

## 4. Data Validation Rules (Zod Schemas)

Every API endpoint and Server Action parses incoming payloads through strict Zod schemas:

```typescript
import { z } from "zod";

// Member Registration Schema
export const CreateMemberSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(150),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Must be a valid 10-digit Indian mobile number"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  idProofType: z.enum(["Aadhaar", "PAN", "Passport", "Voter ID", "Driving License"]),
  idProofNumber: z.string().trim().min(4, "ID proof number required").max(50),
  emergencyContactName: z.string().trim().min(2, "Emergency contact name required"),
  emergencyContactRelation: z.string().trim().min(2, "Relation required"),
  emergencyContactPhone: z.string().regex(/^[6-9]\d{9}$/, "Must be a valid 10-digit mobile number"),
});

// Bed Assignment Schema
export const CreateBedAssignmentSchema = z.object({
  bedId: z.number().int().positive(),
  memberId: z.number().int().positive(),
  startDate: z.coerce.date(),
  agreedMonthlyRent: z.number().positive("Rent must be greater than zero"),
  securityDeposit: z.number().min(0, "Security deposit cannot be negative"),
  rentDueDay: z.number().int().min(1).max(28).default(5),
  notes: z.string().max(500).optional(),
});

// Payment Recording Schema
export const RecordPaymentSchema = z.object({
  rentRecordId: z.number().int().positive(),
  memberId: z.number().int().positive(),
  amount: z.number().positive("Payment amount must be greater than zero"),
  paymentDate: z.coerce.date(),
  paymentMethod: z.enum(["CASH", "UPI", "BANK_TRANSFER"]),
  transactionReference: z.string().trim().max(100).optional(),
  notes: z.string().max(500).optional(),
});
```
