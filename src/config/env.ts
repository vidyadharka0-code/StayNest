import dotenv from "dotenv";
import { z } from "zod";
import { logger } from "../utils/logger.js";

// Load .env variables into process.env (or .env.test if in test mode)
if (process.env.NODE_ENV === "test") {
  dotenv.config({ path: ".env.test", override: true });
} else {
  dotenv.config();
}

const INSECURE_DEFAULT_SECRET = "staynest-super-secure-jwt-secret-key-min-32-chars-long";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z
    .string()
    .default("5000")
    .transform((val) => parseInt(val, 10))
    .refine((val) => val > 0 && val < 65536, "PORT must be between 1 and 65535"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  CORS_ORIGIN: z.string().default("http://localhost:3000,http://127.0.0.1:3000"),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters long")
    .default(INSECURE_DEFAULT_SECRET),
  JWT_EXPIRES_IN: z.string().default("7d"),
  COOKIE_NAME: z.string().default("staynest_token"),
  APP_BASE_URL: z.string().default(process.env.CLIENT_URL || "http://localhost:5173"),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default("StayNest Operations <no-reply@staynest.com>"),
});

export type EnvConfig = z.infer<typeof envSchema>;

let validatedEnv: EnvConfig;

try {
  validatedEnv = envSchema.parse(process.env);

  // In production, strictly reject default or weak secrets
  if (validatedEnv.NODE_ENV === "production") {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET === INSECURE_DEFAULT_SECRET) {
      throw new Error("JWT_SECRET must be explicitly set to a unique, secure secret in production!");
    }
  }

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
