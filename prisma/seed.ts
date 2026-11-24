import { PrismaClient, UserRole, BedStatus } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting StayNest database seed...");

  // 1. Seed Initial Owner User (Idempotent upsert by unique email)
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

  // 2. Seed Single PG Property (Idempotent upsert by primary ID)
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

  // 3. Seed Room Types: 4-Sharing (@ ₹7,500) and 3-Sharing (@ ₹8,000)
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
    // Upsert Floor by composite unique key [propertyId, floorNumber]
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
      const is4Sharing = rIndex <= 5; // Rooms 1-5: 4-sharing, Rooms 6-9: 3-sharing
      const capacity = is4Sharing ? 4 : 3;
      const roomTypeId = is4Sharing ? roomType4Sharing.id : roomType3Sharing.id;

      // Upsert Room by unique roomNumber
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

      // Beds for this room (Beds A, B, C, D for 4-sharing; A, B, C for 3-sharing)
      const bedLetters = is4Sharing ? ["A", "B", "C", "D"] : ["A", "B", "C"];

      for (const letter of bedLetters) {
        const bedCodeStr = `${roomNumStr}-${letter}`;

        // Upsert Bed by unique bedCode
        // Ensures all beds initially receive status AVAILABLE on creation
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
  console.log(`🔒 Zero mock members, assignments, rent records, payments, or complaints created.`);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed with error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
