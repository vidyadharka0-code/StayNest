import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import readline from "readline";

const prisma = new PrismaClient();

function promptHidden(promptText: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(promptText);

    if (process.stdin.isTTY) {
      let input = "";
      process.stdin.setRawMode(true);
      process.stdin.resume();

      const onData = (char: Buffer) => {
        const str = char.toString();

        // Enter key pressed
        if (str === "\r" || str === "\n" || str === "\u0004") {
          process.stdin.removeListener("data", onData);
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write("\n");
          resolve(input.trim());
        }
        // Ctrl+C pressed
        else if (str === "\u0003") {
          process.stdin.removeListener("data", onData);
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write("\nOperation aborted by user.\n");
          process.exit(1);
        }
        // Backspace
        else if (str === "\b" || str === "\x7f") {
          if (input.length > 0) {
            input = input.slice(0, -1);
          }
        }
        // Printable character
        else {
          input += str;
        }
      };

      process.stdin.on("data", onData);
    } else {
      // Non-interactive fallback (e.g. CI pipeline or piped stdin)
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

async function initOwnerPassword() {
  console.log("=================================================");
  console.log("🔐 StayNest Owner Password Initialization Utility");
  console.log("=================================================\n");

  const owner = await prisma.user.findFirst({
    where: { role: UserRole.OWNER },
  });

  if (!owner) {
    console.error("❌ Error: No OWNER account found in database.");
    console.error("Please run 'npm run db:seed' first to seed the initial property and owner.");
    process.exit(1);
  }

  console.log("Target Owner Account Confirmed:");
  console.log(`  - Name:  ${owner.name}`);
  console.log(`  - Email: ${owner.email}`);
  console.log(`  - Role:  ${owner.role}`);
  console.log(`  - ID:    ${owner.id}\n`);

  let password = "";

  // Check if password was provided via environment variable (for non-interactive automation)
  if (process.env.OWNER_INITIAL_PASSWORD) {
    password = process.env.OWNER_INITIAL_PASSWORD.trim();
    console.log("🔒 Password provided via secure environment variable.");
  } else {
    // Interactive hidden prompt (does not echo to terminal or shell history)
    console.log("Enter a new password for the owner account (keystrokes will be hidden for security):");
    password = await promptHidden("New Password: ");

    if (password.length < 8) {
      console.error("\n❌ Error: Password must be at least 8 characters long.");
      process.exit(1);
    }

    const confirmPassword = await promptHidden("Confirm Password: ");
    if (password !== confirmPassword) {
      console.error("\n❌ Error: Passwords do not match. Aborting.");
      process.exit(1);
    }
  }

  if (password.length < 8) {
    console.error("\n❌ Error: Password must be at least 8 characters long.");
    process.exit(1);
  }

  console.log("\nHashing password securely with bcrypt...");
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  // Update existing owner record (increments tokenVersion to invalidate any active sessions)
  await prisma.user.update({
    where: { id: owner.id },
    data: {
      passwordHash,
      tokenVersion: { increment: 1 },
      isActive: true,
    },
  });

  console.log(`\n✅ Password successfully updated for Owner: ${owner.email}`);
  console.log("🔒 Previous sessions have been invalidated across all devices.");
  console.log("✨ Password and hash are never printed or saved in command history.\n");

  await prisma.$disconnect();
}

initOwnerPassword().catch(async (e) => {
  console.error("\n❌ Operation failed:", e);
  await prisma.$disconnect();
  process.exit(1);
});
