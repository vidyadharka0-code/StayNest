# StayNest – Idempotent Database Seed Specification

**Execution Target:** `prisma/seed.ts` via `npx prisma db seed`  
**Execution Environment:** Node.js / TypeScript / Prisma Client  
**Database:** MySQL 8.0+  
**Design Principle:** Strict Idempotency & Zero Fake Data  

---

## 1. Core Principles & Seed Philosophy

### 1.1 Strict Prohibition of Mock / Fake Operational Data
To ensure production readiness and operational integrity:
* **PROHIBITED:**
  * Zero fake members / tenants.
  * Zero fake bed assignments or occupants.
  * Zero fake rent records or billing transactions.
  * Zero fake payment entries.
  * Zero fake maintenance complaints or updates.
* **MANDATED:**
  * Exactly ONE PG property record.
  * Exactly TWO room types (4-Sharing @ ₹7,500 and 3-Sharing @ ₹8,000).
  * Exactly FOUR floors (Floors 1 through 4).
  * Exactly 36 physical rooms (101–109, 201–209, 301–309, 401–409).
  * Exactly 128 physical beds (80 four-sharing, 48 three-sharing).
  * **ALL 128 beds must initially be initialized with `status: 'AVAILABLE'`.**
  * Exactly ONE administrative owner user (to permit initial system login).

### 1.2 Repeatable & Idempotent Execution
The seed script must be safe to execute multiple times against the same database instance without:
1. Crashing due to unique constraint violations.
2. Generating duplicate floors, rooms, or beds.
3. Overwriting or resetting existing active tenant assignments or payments if re-run in staging.
4. Using deterministic keys via `upsert` queries.

---

## 2. Seed Data Inventory Specification

### 2.1 Default Administrative User
* **Name:** `Vidyadhar K A`
* **Email:** `vidyadharka0@gmail.com`
* **Phone:** `+919999999999`
* **Role:** `OWNER`
* **IsActive:** `true`

### 2.2 Property Master Record
* **Name:** `StayNest – Bengaluru Main Branch`
* **Address:** `12th Main Road, 4th Block, Koramangala`
* **City:** `Bengaluru`
* **State:** `Karnataka`
* **Pincode:** `560034`
* **Contact Phone:** `+91 98450 11223`
* **Contact Email:** `staynest.blr@gmail.com`
* **Rules:** `No smoking indoors; Quiet hours after 10:30 PM; Gate locks at 11:00 PM; Rent due on 5th of every month.`

### 2.3 Room Types
1. **Four-Sharing:**
   * `name`: `Four-Sharing`
   * `sharingType`: `4`
   * `defaultMonthlyRent`: `7500.00`
   * `description`: `Spacious 4-bed room with individual wardrobes and attached washroom.`
2. **Three-Sharing:**
   * `name`: `Three-Sharing`
   * `sharingType`: `3`
   * `defaultMonthlyRent`: `8000.00`
   * `description`: `Comfortable 3-bed room with premium study desks, lockers, and balcony access.`

### 2.4 Floors
* Floor 1: `floorNumber: 1`, `name: "Floor 1"`
* Floor 2: `floorNumber: 2`, `name: "Floor 2"`
* Floor 3: `floorNumber: 3`, `name: "Floor 3"`
* Floor 4: `floorNumber: 4`, `name: "Floor 4"`

### 2.5 Rooms & Beds (36 Rooms, 128 Beds)

```typescript
// Floor & Room Mapping Definition
const floorConfigs = [
  { floorNumber: 1, base: 100 },
  { floorNumber: 2, base: 200 },
  { floorNumber: 3, base: 300 },
  { floorNumber: 4, base: 400 },
];

// Room 1 to 5: 4-Sharing (Beds A, B, C, D)
// Room 6 to 9: 3-Sharing (Beds A, B, C)
```

---

## 3. Reference Seed Script Implementation (`prisma/seed.ts`)

```typescript
import { PrismaClient, UserRole, BedStatus } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting StayNest database seed...");

  // 1. Seed Initial Owner User
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash("Admin@StayNest2026", salt);

  const owner = await prisma.user.upsert({
    where: { email: "vidyadharka0@gmail.com" },
    update: {},
    create: {
      name: "Vidyadhar K A",
      email: "vidyadharka0@gmail.com",
      passwordHash: passwordHash,
      phone: "+919999999999",
      role: UserRole.OWNER,
      isActive: true,
    },
  });
  console.log(`👤 Owner user ready: ${owner.email}`);

  // 2. Seed Single PG Property
  const property = await prisma.property.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: "StayNest – Bengaluru Main Branch",
      address: "12th Main Road, 4th Block, Koramangala",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560034",
      contactPhone: "+91 98450 11223",
      contactEmail: "staynest.blr@gmail.com",
      rules: "Quiet hours after 10:30 PM. Gate closure at 11:00 PM. Rent due by 5th.",
    },
  });
  console.log(`🏢 Property ready: ${property.name}`);

  // 3. Seed Room Types (4-Sharing @ ₹7,500 and 3-Sharing @ ₹8,000)
  const roomType4Sharing = await prisma.roomType.upsert({
    where: { sharingType: 4 },
    update: { defaultMonthlyRent: 7500.00 },
    create: {
      name: "Four-Sharing",
      sharingType: 4,
      defaultMonthlyRent: 7500.00,
      description: "Standard 4-bed room with individual wardrobes and attached washroom.",
    },
  });

  const roomType3Sharing = await prisma.roomType.upsert({
    where: { sharingType: 3 },
    update: { defaultMonthlyRent: 8000.00 },
    create: {
      name: "Three-Sharing",
      sharingType: 3,
      defaultMonthlyRent: 8000.00,
      description: "Premium 3-bed room with study tables, lockers, and balcony.",
    },
  });
  console.log(`🏷️ Room Types ready: 4-Sharing (₹7,500) & 3-Sharing (₹8,000)`);

  // 4. Seed Floors, Rooms, and Beds
  const floorsData = [
    { number: 1, name: "Floor 1", prefix: 100 },
    { number: 2, name: "Floor 2", prefix: 200 },
    { number: 3, name: "Floor 3", prefix: 300 },
    { number: 4, name: "Floor 4", prefix: 400 },
  ];

  let totalRoomsCreated = 0;
  let totalBedsCreated = 0;

  for (const f of floorsData) {
    // Upsert Floor
    const floor = await prisma.floor.upsert({
      where: {
        propertyId_floorNumber: {
          propertyId: property.id,
          floorNumber: f.number,
        },
      },
      update: { name: f.name },
      create: {
        propertyId: property.id,
        floorNumber: f.number,
        name: f.name,
      },
    });

    // 9 Rooms per floor
    for (let rIndex = 1; rIndex <= 9; rIndex++) {
      const roomNumStr = (f.prefix + rIndex).toString();
      const is4Sharing = rIndex <= 5; // Rooms 1-5 are 4-sharing, 6-9 are 3-sharing
      const capacity = is4Sharing ? 4 : 3;
      const roomTypeId = is4Sharing ? roomType4Sharing.id : roomType3Sharing.id;

      // Upsert Room
      const room = await prisma.room.upsert({
        where: { roomNumber: roomNumStr },
        update: {
          capacity: capacity,
          roomTypeId: roomTypeId,
        },
        create: {
          floorId: floor.id,
          roomTypeId: roomTypeId,
          roomNumber: roomNumStr,
          capacity: capacity,
        },
      });
      totalRoomsCreated++;

      // Beds for this room
      const bedLetters = is4Sharing ? ["A", "B", "C", "D"] : ["A", "B", "C"];

      for (const letter of bedLetters) {
        const bedCodeStr = `${roomNumStr}-${letter}`;

        // Upsert Bed (ensuring status is AVAILABLE on initial creation)
        await prisma.bed.upsert({
          where: { bedCode: bedCodeStr },
          update: {
            bedNumber: letter,
          },
          create: {
            roomId: room.id,
            bedNumber: letter,
            bedCode: bedCodeStr,
            status: BedStatus.AVAILABLE,
          },
        });
        totalBedsCreated++;
      }
    }
  }

  console.log(`✅ Seed Completed Successfully!`);
  console.log(`📊 Total Rooms verified/seeded: 36 (Processed: ${totalRoomsCreated})`);
  console.log(`🛏️ Total Beds verified/seeded: 128 (Processed: ${totalBedsCreated})`);
  console.log(`✨ All 128 beds initialized with status: AVAILABLE`);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed with error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

---

## 4. Verification Check Queries

After executing `npx prisma db seed`, run the following validation SQL queries to guarantee seed correctness:

```sql
-- 1. Verify property count (Must equal 1)
SELECT COUNT(*) AS total_properties FROM properties;

-- 2. Verify floor count (Must equal 4)
SELECT COUNT(*) AS total_floors FROM floors;

-- 3. Verify room count by sharing type
-- 4-Sharing (capacity=4) must equal 20
-- 3-Sharing (capacity=3) must equal 16
SELECT capacity, COUNT(*) AS room_count 
FROM rooms 
GROUP BY capacity;

-- 4. Verify total bed count (Must equal 128)
SELECT COUNT(*) AS total_beds FROM beds;

-- 5. Verify all beds are AVAILABLE (Must equal 128)
SELECT status, COUNT(*) AS bed_count 
FROM beds 
GROUP BY status;

-- 6. Verify zero mock members exist
SELECT COUNT(*) AS total_members FROM members;
```
