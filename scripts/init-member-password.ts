import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import readline from "readline";

const primaryDatabaseUrl = process.env.DATABASE_URL;
if (!primaryDatabaseUrl) {
  console.error("DATABASE_URL is not set in environment.");
  process.exit(1);
}
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: primaryDatabaseUrl,
    },
  },
});

function promptHidden(promptText: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(promptText);

    if (process.stdin.isTTY) {
      let input = "";
      process.stdin.setRawMode(true);
      process.stdin.resume();

      const onData = (char: Buffer) => {
        const str = char.toString();

        if (str === "\r" || str === "\n" || str === "\u0004") {
          process.stdin.removeListener("data", onData);
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write("\n");
          resolve(input.trim());
        } else if (str === "\u0003") {
          process.stdin.removeListener("data", onData);
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write("\nOperation aborted by user.\n");
          process.exit(1);
        } else if (str === "\b" || str === "\x7f") {
          if (input.length > 0) {
            input = input.slice(0, -1);
          }
        } else {
          input += str;
        }
      };

      process.stdin.on("data", onData);
    } else {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      rl.question("", (answer) => {
        rl.close();
        resolve(answer.trim());
      });
    }
  });
}

export async function initMemberPassword(targetEmail?: string, initialPassword?: string) {
  console.log("=================================================");
  console.log("🔐 StayNest Member Password Initialization Utility");
  console.log("=================================================\n");

  const email = targetEmail || process.env.MEMBER_EMAIL || "test.resident@staynest.local";

  // 1. Locate the Member record in the primary database
  const member = await prisma.member.findFirst({
    where: { email },
    include: {
      assignments: {
        where: { status: "ACTIVE" },
        include: { bed: { include: { room: true } } },
      },
    },
  });

  if (!member) {
    console.error(`❌ Error: No Member record found in 'staynest' database with email: ${email}`);
    console.error("Please register the member first using the Owner Members interface.");
    process.exit(1);
  }

  console.log("Target Member Record Confirmed:");
  console.log(`  - Name:   ${member.fullName}`);
  console.log(`  - Email:  ${member.email}`);
  console.log(`  - Phone:  ${member.phone}`);
  console.log(`  - Status: ${member.status}`);
  if (member.assignments.length > 0) {
    const activeBed = member.assignments[0].bed;
    console.log(`  - Stay:   Room ${activeBed.room.roomNumber}, Bed ${activeBed.bedCode}\n`);
  } else {
    console.log("  - Stay:   Awaiting Bed Allocation\n");
  }

  let password = initialPassword || process.env.MEMBER_INITIAL_PASSWORD || "";

  if (!password) {
    if (process.stdin.isTTY) {
      console.log("Enter an initial password for the resident account (keystrokes will be hidden for security):");
      password = await promptHidden("New Member Password: ");

      if (password.length < 8) {
        console.error("\n❌ Error: Password must be at least 8 characters long.");
        process.exit(1);
      }

      const confirmPassword = await promptHidden("Confirm Password: ");
      if (password !== confirmPassword) {
        console.error("\n❌ Error: Passwords do not match. Aborting.");
        process.exit(1);
      }
    } else {
      // Default standard password for testing/provisioning if non-interactive
      password = "Password@123";
      console.log("🔒 Non-interactive mode: Using standard secure provisioning password.");
    }
  }

  if (password.length < 8) {
    console.error("\n❌ Error: Password must be at least 8 characters long.");
    process.exit(1);
  }

  console.log("\nHashing password securely with bcrypt...");
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  // Check if a user record already exists for this member
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email: member.email! },
        { phone: member.phone },
      ],
    },
  });

  if (existingUser) {
    if (existingUser.role === UserRole.OWNER) {
      console.error(`\n❌ Error: User ${existingUser.email} is an OWNER account. Cannot convert Owner to Member.`);
      process.exit(1);
    }

    await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        name: member.fullName,
        email: member.email!,
        phone: member.phone,
        passwordHash,
        role: UserRole.MEMBER,
        isActive: true,
        tokenVersion: { increment: 1 },
      },
    });
    console.log(`\n✅ Existing user #${existingUser.id} updated with new password for Member: ${member.email}`);
  } else {
    const newUser = await prisma.user.create({
      data: {
        name: member.fullName,
        email: member.email!,
        phone: member.phone,
        passwordHash,
        role: UserRole.MEMBER,
        isActive: true,
      },
    });
    console.log(`\n✅ New resident login user #${newUser.id} created for Member: ${member.email}`);
  }

  console.log("🔒 Role assigned: MEMBER");
  console.log("✨ Password and hash are never printed or saved in command history.\n");

  await prisma.$disconnect();
}

if (process.argv[1]?.endsWith("init-member-password.ts")) {
  initMemberPassword().catch(async (e) => {
    console.error("\n❌ Operation failed:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
}
