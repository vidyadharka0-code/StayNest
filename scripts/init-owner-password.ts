import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

async function initOwnerPassword() {
  console.log("🔐 StayNest Owner Password Management Utility\n");

  const providedPassword = process.argv[2];

  const owner = await prisma.user.findFirst({
    where: { role: UserRole.OWNER },
  });

  if (!owner) {
    console.error("❌ Error: No OWNER account found in the database. Please run 'npm run db:seed' first.");
    process.exit(1);
  }

  let newPassword = providedPassword;
  let isGenerated = false;

  if (!newPassword) {
    // Generate a secure 16-character random password if none provided
    newPassword = crypto.randomBytes(12).toString("base64url");
    isGenerated = true;
  }

  if (newPassword.length < 8) {
    console.error("❌ Error: Password must be at least 8 characters long.");
    process.exit(1);
  }

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(newPassword, salt);

  await prisma.user.update({
    where: { id: owner.id },
    data: { passwordHash, isActive: true },
  });

  console.log(`✅ Successfully updated password for Owner: ${owner.email}`);
  if (isGenerated) {
    console.log(`🔑 Generated Password: ${newPassword}`);
    console.log("⚠️ Please save this password securely. It will not be shown again.");
  } else {
    console.log("🔑 Custom password applied successfully.");
  }

  await prisma.$disconnect();
}

initOwnerPassword().catch(async (e) => {
  console.error("❌ Failed to update owner password:", e);
  await prisma.$disconnect();
  process.exit(1);
});
