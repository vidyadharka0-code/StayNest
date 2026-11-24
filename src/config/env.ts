import dotenv from "dotenv";
import { z } from "zod";
import { logger } from "../utils/logger.js";

// Load .env variables into process.env
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z
    .string()
    .default("5000")
    .transform((val) => parseInt(val, 10))
    .refine((val) => val > 0 && val < 65536, "PORT must be between 1 and 65535"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  CORS_ORIGIN: z.string().default("*"),
  JWT_SECRET: z
    .string()
    .min(16, "JWT_SECRET must be at least 16 characters")
    .default("staynest-super-secure-jwt-secret-key-min-32-chars-long"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  COOKIE_NAME: z.string().default("staynest_token"),
});

export type EnvConfig = z.infer<typeof envSchema>;

let validatedEnv: EnvConfig;

try {
  validatedEnv = envSchema.parse(process.env);

  // Validate DATABASE_URL format safely
  try {
    const parsed = new URL(validatedEnv.DATABASE_URL);
    if (parsed.protocol !== "mysql:") {
      throw new Error(`DATABASE_URL protocol must be 'mysql:', received '${parsed.protocol}'`);
    }
    const dbName = parsed.pathname.replace(/^\//, "");
    if (!dbName) {
      throw new Error("DATABASE_URL must specify a target database name");
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    logger.error("Invalid DATABASE_URL configuration", { reason: errorMsg });
    process.exit(1);
  }

  logger.info("Environment configuration validated successfully", {
    NODE_ENV: validatedEnv.NODE_ENV,
    PORT: validatedEnv.PORT,
    DATABASE_TARGET: new URL(validatedEnv.DATABASE_URL).pathname.replace(/^\//, ""),
  });
} catch (error) {
  if (error instanceof z.ZodError) {
    const issues = error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    logger.error("Environment variable validation failed", { issues });
  } else {
    logger.error("Unexpected error validating environment variables", { error });
  }
  process.exit(1);
}

export const env = validatedEnv;
