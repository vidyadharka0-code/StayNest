/**
 * StayNest – Test Preflight & Database Isolation Safety Guard
 *
 * This module MUST be imported at the very top of every test runner script.
 *
 * It enforces:
 * 1. Explicit loading of .env.test with override: true.
 * 2. Strict static verification: DATABASE_URL must target EXACTLY 'staynest_test'.
 * 3. Never silently falls back to .env or 'staynest'.
 * 4. Runtime assertion against the live MySQL server: SELECT DATABASE() must return 'staynest_test'.
 * 5. Aborts immediately before any test query or teardown can run if the database is incorrect.
 */

import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "@prisma/client";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envTestPath = path.resolve(__dirname, "../.env.test");

// 1. Explicitly load .env.test with override: true
const result = dotenv.config({ path: envTestPath, override: true });
if (result.error) {
  console.error("\n❌ [CRITICAL SAFETY ABORT] Failed to load .env.test:", result.error.message);
  console.error("Automated tests must run with .env.test present. Never fallback to .env!\n");
  process.exit(1);
}

// 2. Strict static check: Verify DATABASE_URL target database name is EXACTLY 'staynest_test'
const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error("\n❌ [CRITICAL SAFETY ABORT] DATABASE_URL is not set in .env.test!\n");
  process.exit(1);
}

let targetDb = "";
try {
  const parsed = new URL(dbUrl);
  targetDb = parsed.pathname.replace(/^\//, "");
} catch {
  console.error("\n❌ [CRITICAL SAFETY ABORT] Malformed DATABASE_URL in .env.test!\n");
  process.exit(1);
}

if (targetDb !== "staynest_test") {
  console.error(`\n❌ [CRITICAL SAFETY ABORT] UNAPPROVED TARGET DATABASE DETECTED: '${targetDb}'`);
  console.error("Automated tests are STRICTLY RESTRICTED to database: 'staynest_test'.");
  console.error("Refusing to execute queries or cleanup on any development or production database.\n");
  process.exit(1);
}

// 3. Set test environment flags
process.env.NODE_ENV = "test";
process.env.DISABLE_RATE_LIMIT = "true";

// 4. Runtime assertion: Query MySQL to confirm the active connected database is 'staynest_test'
const safetyPrisma = new PrismaClient({
  datasources: {
    db: { url: dbUrl },
  },
});

try {
  const rows = await safetyPrisma.$queryRawUnsafe<Array<{ db: string }>>("SELECT DATABASE() as db;");
  const activeDb = rows?.[0]?.db;
  if (activeDb !== "staynest_test") {
    console.error(`\n❌ [CRITICAL RUNTIME SAFETY ABORT] Connected MySQL database is '${activeDb}'!`);
    console.error("Expected EXACTLY 'staynest_test'. Aborting execution immediately to prevent data corruption.\n");
    process.exit(1);
  }
} catch (err: any) {
  console.error("\n❌ [CRITICAL RUNTIME SAFETY ABORT] Failed to verify active database:", err?.message || err);
  process.exit(1);
} finally {
  await safetyPrisma.$disconnect();
}
