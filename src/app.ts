import express, { Express } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import apiRoutes from "./routes/index.js";
import { csrfProtection } from "./middleware/csrfProtection.js";
import { notFoundHandler } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";

export function createApp(): Express {
  const app = express();

  // Disable 'trust proxy' by default to prevent IP spoofing in single-instance deployments
  app.set("trust proxy", false);

  // 1. Security & Headers
  app.use(helmet());

  // 2. CORS configuration (credentials enabled for secure cookies)
  const allowedCorsOrigins =
    env.CORS_ORIGIN === "*"
      ? true
      : env.CORS_ORIGIN.split(",").map((o) => o.trim());

  app.use(
    cors({
      origin: allowedCorsOrigins,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );

  // 3. Cookie & Body Parsing
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  // 4. CSRF / Origin Validation for state-changing requests
  app.use(csrfProtection);

  // 5. Request Logging (skip in test mode)
  if (env.NODE_ENV !== "test") {
    app.use(morgan(env.NODE_ENV === "development" ? "dev" : "combined"));
  }

  // 6. Mount API Routes
  app.use("/api", apiRoutes);

  // 7. 404 Handler for undefined routes
  app.use(notFoundHandler);

  // 8. Centralized Error Handler
  app.use(errorHandler);

  return app;
}
