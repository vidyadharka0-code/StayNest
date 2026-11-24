import { PrismaClient } from "@prisma/client";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma =
  global.__prisma ||
  new PrismaClient({
    log:
      env.NODE_ENV === "development"
        ? [
            { emit: "event", level: "query" },
            { emit: "event", level: "error" },
            { emit: "event", level: "warn" },
          ]
        : [{ emit: "event", level: "error" }],
  });

if (env.NODE_ENV === "development") {
  global.__prisma = prisma;
}

// Optional query timing/logging in development
if (env.NODE_ENV === "development") {
  // @ts-expect-error Prisma event typing
  prisma.$on("query", (e: { query: string; duration: number }) => {
    // Only log slow queries or debug level
    if (e.duration > 100) {
      logger.warn(`Slow Query (${e.duration}ms)`, { query: e.query });
    }
  });

  // @ts-expect-error Prisma event typing
  prisma.$on("error", (e: { message: string }) => {
    logger.error("Prisma Database Error", { message: e.message });
  });
}

export async function checkDatabaseConnection(): Promise<{
  connected: boolean;
  latencyMs: number;
  version?: string;
  error?: string;
}> {
  const start = Date.now();
  try {
    const res = await prisma.$queryRaw<Array<{ version: string }>>`SELECT @@version AS version`;
    const latencyMs = Date.now() - start;
    const version = res && res[0] ? res[0].version : "unknown";
    return { connected: true, latencyMs, version };
  } catch (err: unknown) {
    const latencyMs = Date.now() - start;
    const error = err instanceof Error ? err.message : String(err);
    return { connected: false, latencyMs, error };
  }
}
