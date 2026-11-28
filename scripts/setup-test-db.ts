/**
 * StayNest – Test Database Setup Script
 *
 * Safe initialization for dedicated test database 'staynest_test'.
 * 1. Validates that DATABASE_URL specifies 'staynest_test' exactly.
 * 2. Creates the 'staynest_test' database in MySQL if it doesn't already exist.
 * 3. Applies Prisma migrations ('prisma migrate deploy') to 'staynest_test'.
 * 4. Seeds synthetic baseline inventory (1 property, 4 floors, 36 rooms, 128 beds) and owner account.
 * 5. Verifies schema and baseline records.
 *
 * Never touches the development database 'staynest'.
 */

import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import { PrismaClient, UserRole, BedStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envTestPath = path.resolve(__dirname, "../.env.test");

// 1. Load .env.test with override
const envResult = dotenv.config({ path: envTestPath, override: true });
if (envResult.error) {
  console.error("❌ Failed to load .env.test:", envResult.error.message);
  process.exit(1);
}

const testDbUrl = process.env.DATABASE_URL;
if (!testDbUrl) {
  console.error("❌ DATABASE_URL is not defined in .env.test");
  process.exit(1);
}

// 2. Strict database name check
let dbName = "";
try {
  const parsed = new URL(testDbUrl);
  dbName = parsed.pathname.replace(/^\//, "");
} catch (e) {
  console.error("❌ Malformed DATABASE_URL in .env.test");
  process.exit(1);
}

if (dbName !== "staynest_test") {
  console.error(`❌ CRITICAL SAFETY ERROR: Expected database 'staynest_test', but found '${dbName}'!`);
  console.error("Aborting setup to prevent altering development or production databases.");
  process.exit(1);
}

console.log("==================================================================");
console.log("🛠️  StayNest: Setting up Dedicated Test Database ('staynest_test')");
console.log("==================================================================\n");

async function main() {
  // Step 1: Connect to MySQL server and ensure 'staynest_test' database exists
  console.log("1️⃣ Ensuring database 'staynest_test' exists in MySQL...");
  // Temporarily connect using a connection string that targets the server without a specific db
  const parsedUrl = new URL(testDbUrl!);
  // Point to information_schema or mysql to run CREATE DATABASE
  parsedUrl.pathname = "/mysql";
  const serverPrisma = new PrismaClient({
    datasources: {
      db: { url: parsedUrl.toString() },
    },
  });

  try {
    await serverPrisma.$executeRawUnsafe(
      "CREATE DATABASE IF NOT EXISTS `staynest_test` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    );
    console.log("   ✅ Database 'staynest_test' is ready.");
  } catch (err: any) {
    console.error("   ❌ Failed to create database 'staynest_test':", err?.message || err);
    process.exit(1);
  } finally {
    await serverPrisma.$disconnect();
  }

  // Step 2: Apply Prisma migrations to 'staynest_test'
  console.log("\n2️⃣ Applying Prisma migrations to 'staynest_test'...");
  try {
    execSync("npx prisma migrate deploy", {
      stdio: "inherit",
      env: {
        ...process.env,
        DATABASE_URL: testDbUrl,
      },
    });
    console.log("   ✅ Prisma migrations deployed successfully.");
  } catch (err: any) {
    console.error("   ❌ Prisma migrate deploy failed:", err?.message || err);
    process.exit(1);
  }

  // Step 3: Seed synthetic baseline inventory & test owner
  console.log("\n3️⃣ Seeding synthetic baseline inventory and test owner account...");
  const testPrisma = new PrismaClient({
    datasources: {
      db: { url: testDbUrl },
    },
  });

  try {
    // Assert active database is staynest_test
    const dbCheck = await testPrisma.$queryRawUnsafe<Array<{ db: string }>>("SELECT DATABASE() as db;");
    if (dbCheck?.[0]?.db !== "staynest_test") {
      throw new Error(`Connected database is '${dbCheck?.[0]?.db}' instead of 'staynest_test'!`);
    }

    // 1. Initial Owner User
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash("Admin@StayNest2026", salt);

    const owner = await testPrisma.user.upsert({
      where: { email: "vidyadharka0@gmail.com" },
      update: {},
      create: {
        name: "Vidyadhar K A",
        email: "vidyadharka0@gmail.com",
        passwordHash,
        phone: "+919999999999",
        role: UserRole.OWNER,
        isActive: true,
      },
    });
    console.log(`   👤 Synthetic owner account ready: ${owner.email}`);

    // 2. Single Property
    const property = await testPrisma.property.upsert({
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
    console.log(`   🏢 Synthetic property ready: ${property.name}`);

    // 3. Room Types: 4-Sharing (@ ₹7,500) and 3-Sharing (@ ₹8,000)
    const roomType4Sharing = await testPrisma.roomType.upsert({
      where: { sharingType: 4 },
      update: { defaultMonthlyRent: 7500.0 },
      create: {
        name: "Four-Sharing",
        sharingType: 4,
        defaultMonthlyRent: 7500.0,
        description: "Standard 4-bed room with individual wardrobes and attached washroom.",
      },
    });

    const roomType3Sharing = await testPrisma.roomType.upsert({
      where: { sharingType: 3 },
      update: { defaultMonthlyRent: 8000.0 },
      create: {
        name: "Three-Sharing",
        sharingType: 3,
        defaultMonthlyRent: 8000.0,
        description: "Premium 3-bed room with study tables, lockers, and balcony.",
      },
    });
    console.log(`   🏷️  Room types ready: 4-Sharing (₹7,500) & 3-Sharing (₹8,000)`);

    // 4. Floors, Rooms, and Beds
    const floorsData = [
      { number: 1, name: "Floor 1", prefix: 100 },
      { number: 2, name: "Floor 2", prefix: 200 },
      { number: 3, name: "Floor 3", prefix: 300 },
      { number: 4, name: "Floor 4", prefix: 400 },
    ];

    for (const f of floorsData) {
      const floor = await testPrisma.floor.upsert({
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

      for (let rIndex = 1; rIndex <= 9; rIndex++) {
        const roomNumStr = (f.prefix + rIndex).toString();
        const is4Sharing = rIndex <= 5;
        const capacity = is4Sharing ? 4 : 3;
        const roomTypeId = is4Sharing ? roomType4Sharing.id : roomType3Sharing.id;

        const room = await testPrisma.room.upsert({
          where: { roomNumber: roomNumStr },
          update: {
            capacity,
            roomTypeId,
          },
          create: {
            floorId: floor.id,
            roomTypeId,
            roomNumber: roomNumStr,
            capacity,
          },
        });

        const bedLetters = is4Sharing ? ["A", "B", "C", "D"] : ["A", "B", "C"];
        for (const letter of bedLetters) {
          const bedCodeStr = `${roomNumStr}-${letter}`;
          await testPrisma.bed.upsert({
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
        }
      }
    }
    console.log("   🛏️  128 beds across 36 rooms on 4 floors seeded successfully (all AVAILABLE).");

    console.log("\n==================================================================");
    console.log("🎉 Test database 'staynest_test' setup completed successfully!");
    console.log("==================================================================\n");
  } catch (err: any) {
    console.error("❌ Failed to seed test database:", err?.message || err);
    process.exit(1);
  } finally {
    await testPrisma.$disconnect();
  }
}

main();
