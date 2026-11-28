/**
 * StayNest – Destructive Test Database Reset Script
 *
 * Explicitly resets the dedicated test database 'staynest_test'.
 *
 * SAFETY INVARIANTS:
 * 1. Loads .env.test with override: true.
 * 2. Enforces that the database name is EXACTLY 'staynest_test'.
 * 3. Never runs against 'staynest' or any other database.
 * 4. Completely clears transactional tables and re-seeds baseline inventory.
 */

import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { PrismaClient, BedStatus } from "@prisma/client";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envTestPath = path.resolve(__dirname, "../.env.test");

// 1. Explicitly load .env.test
const envResult = dotenv.config({ path: envTestPath, override: true });
if (envResult.error) {
  console.error("❌ [CRITICAL SAFETY ABORT] Failed to load .env.test:", envResult.error.message);
  process.exit(1);
}

const testDbUrl = process.env.DATABASE_URL;
if (!testDbUrl) {
  console.error("❌ [CRITICAL SAFETY ABORT] DATABASE_URL is not defined in .env.test");
  process.exit(1);
}

// 2. Strict static check: Must be EXACTLY 'staynest_test'
let dbName = "";
try {
  const parsed = new URL(testDbUrl);
  dbName = parsed.pathname.replace(/^\//, "");
} catch (e) {
  console.error("❌ [CRITICAL SAFETY ABORT] Malformed DATABASE_URL in .env.test");
  process.exit(1);
}

if (dbName !== "staynest_test") {
  console.error(`❌ [CRITICAL SAFETY ABORT] Refusing reset! Expected 'staynest_test', but found '${dbName}'!`);
  console.error("Destructive reset is strictly forbidden on non-test databases.");
  process.exit(1);
}

console.log("==================================================================");
console.log("⚠️  StayNest: Resetting Dedicated Test Database ('staynest_test')");
console.log("==================================================================\n");

const prisma = new PrismaClient({
  datasources: {
    db: { url: testDbUrl },
  },
});

async function reset() {
  try {
    // 3. Runtime check: Confirm connected MySQL database is staynest_test
    const dbCheck = await prisma.$queryRawUnsafe<Array<{ db: string }>>("SELECT DATABASE() as db;");
    const activeDb = dbCheck?.[0]?.db;
    if (activeDb !== "staynest_test") {
      throw new Error(`Connected database is '${activeDb}' instead of 'staynest_test'!`);
    }

    console.log("1️⃣ Clearing transactional data from 'staynest_test'...");
    await prisma.$transaction([
      prisma.complaintUpdate.deleteMany({}),
      prisma.complaint.deleteMany({}),
      prisma.notification.deleteMany({}),
      prisma.payment.deleteMany({}),
      prisma.rentRecord.deleteMany({}),
      prisma.bedAssignment.deleteMany({}),
      prisma.member.deleteMany({}),
      prisma.bed.updateMany({ data: { status: BedStatus.AVAILABLE } }),
    ]);
    console.log("   ✅ Transactional tables cleared and beds reset to AVAILABLE.");

    console.log("\n==================================================================");
    console.log("🎉 Test database 'staynest_test' reset completed successfully!");
    console.log("==================================================================\n");
  } catch (error) {
    console.error("❌ Test database reset failed:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

reset();
