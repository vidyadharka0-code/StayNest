import { PrismaClient } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) {
    console.error("FAIL: .env file does not exist in project root");
    process.exit(1);
  }

  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = trimmed.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      let val = match[2].trim();
      val = val.replace(/^["'](.*)["']$/, "$1");
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function run() {
  loadEnvFile();

  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    console.error("FAIL: DATABASE_URL is not set in .env");
    process.exit(1);
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    console.error("FAIL: DATABASE_URL is not a valid URL format");
    process.exit(1);
  }

  // Safe checks without printing credentials
  const protocol = parsed.protocol;
  const host = parsed.hostname;
  const port = parsed.port || "3306";
  const dbName = parsed.pathname.replace(/^\//, "");

  console.log(`[Config Check] Protocol: ${protocol}`);
  console.log(`[Config Check] Host: ${host}`);
  console.log(`[Config Check] Port: ${port}`);
  console.log(`[Config Check] Target Database: ${dbName}`);

  if (protocol !== "mysql:") {
    console.error(`FAIL: Protocol must be 'mysql:', found '${protocol}'`);
    process.exit(1);
  }

  if (host !== "127.0.0.1" && host !== "localhost") {
    console.error(`FAIL: Host is not local (${host})`);
    process.exit(1);
  }

  if (dbName !== "staynest") {
    console.error(`FAIL: Target database must be 'staynest', found '${dbName}'`);
    process.exit(1);
  }

  console.log("[Config Check] DATABASE_URL points correctly to local MySQL database 'staynest'.\n");

  // Step 1: Attempt connection to staynest with Prisma
  console.log("Testing connection to database 'staynest' via Prisma...");
  const prisma = new PrismaClient();

  try {
    await prisma.$connect();
    // Test basic query and fetch schema details
    const versionRes = await prisma.$queryRaw<Array<{ version: string }>>`SELECT @@version AS version`;
    const schemaRes = await prisma.$queryRaw<Array<{ default_character_set_name: string; default_collation_name: string }>>`
      SELECT default_character_set_name, default_collation_name 
      FROM information_schema.SCHEMATA 
      WHERE schema_name = 'staynest'
    `;

    console.log("SUCCESS: Connected to database 'staynest' successfully!");
    if (versionRes && versionRes[0]) {
      console.log(`MySQL Server Version: ${versionRes[0].version}`);
    }
    if (schemaRes && schemaRes[0]) {
      const row: any = schemaRes[0];
      const charSet = row.default_character_set_name || row.DEFAULT_CHARACTER_SET_NAME;
      const collation = row.default_collation_name || row.DEFAULT_COLLATION_NAME;
      console.log(`Database Character Set: ${charSet}`);
      console.log(`Database Collation: ${collation}`);
    }
    console.log("Database 'staynest' exists, is verified, and is fully reachable.");
    await prisma.$disconnect();
    process.exit(0);
  } catch (error: any) {
    await prisma.$disconnect();

    // Check if error is database does not exist (P1003)
    if (error?.code === "P1003" || error?.message?.includes("Unknown database") || error?.message?.includes("does not exist")) {
      console.log("Database 'staynest' does not exist yet. Attempting safe creation...");

      // Construct server-level connection URL targeting default 'mysql' database
      const serverUrl = new URL(rawUrl);
      serverUrl.pathname = "/mysql";

      const serverPrisma = new PrismaClient({
        datasources: {
          db: {
            url: serverUrl.toString(),
          },
        },
      });

      try {
        await serverPrisma.$connect();
        await serverPrisma.$executeRawUnsafe(
          "CREATE DATABASE IF NOT EXISTS `staynest` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
        );
        console.log("SUCCESS: Database 'staynest' created safely (or verified existing).");
        await serverPrisma.$disconnect();

        // Re-verify connection to staynest
        const retryPrisma = new PrismaClient();
        await retryPrisma.$connect();
        const retrySchema = await retryPrisma.$queryRaw<Array<{ default_character_set_name: string; default_collation_name: string }>>`
          SELECT default_character_set_name, default_collation_name 
          FROM information_schema.SCHEMATA 
          WHERE schema_name = 'staynest'
        `;
        console.log("SUCCESS: Re-connected to database 'staynest' successfully!");
        if (retrySchema && retrySchema[0]) {
          console.log(`Database Character Set: ${retrySchema[0].default_character_set_name}`);
          console.log(`Database Collation: ${retrySchema[0].default_collation_name}`);
        }
        console.log("Database 'staynest' is reachable.");
        await retryPrisma.$disconnect();
        process.exit(0);
      } catch (createErr: any) {
        await serverPrisma.$disconnect();
        console.error("FAIL: Could not create database 'staynest':");
        if (createErr?.code) console.error(`Error Code: ${createErr.code}`);
        if (createErr?.message) {
          const cleanMsg = createErr.message.replace(/:[^:@]+@/, ":****@");
          console.error(cleanMsg);
        }
        process.exit(1);
      }
    } else if (error?.code === "P1000" || error?.message?.includes("Access denied")) {
      console.error("FAIL: Authentication failed against MySQL database server.");
      console.error("Error Code: P1000 (Authentication error). Please verify the user and password in .env.");
      process.exit(1);
    } else {
      console.error("FAIL: Database connection test failed.");
      if (error?.code) console.error(`Error Code: ${error.code}`);
      if (error?.message) {
        const cleanMsg = error.message.replace(/:[^:@]+@/, ":****@");
        console.error(cleanMsg);
      }
      process.exit(1);
    }
  }
}

run();
