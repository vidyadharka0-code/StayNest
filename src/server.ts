import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma, checkDatabaseConnection } from "./config/prisma.js";
import { logger } from "./utils/logger.js";

const app = createApp();

const server = app.listen(env.PORT, async () => {
  logger.info(`🚀 StayNest Backend listening on http://localhost:${env.PORT}`);
  logger.info(`🩺 Health check available at: http://localhost:${env.PORT}/api/health`);

  // Quick initial check of database connectivity
  const dbHealth = await checkDatabaseConnection();
  if (dbHealth.connected) {
    logger.info(`✅ Connected to MySQL database (${dbHealth.latencyMs}ms latency) [MySQL ${dbHealth.version}]`);
  } else {
    logger.error(`❌ Database connection failed on startup: ${dbHealth.error}`);
  }
});

// Graceful shutdown handling
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    logger.info("HTTP server closed.");
    try {
      await prisma.$disconnect();
      logger.info("Database connection closed cleanly.");
      process.exit(0);
    } catch (err) {
      logger.error("Error during database disconnection", { err });
      process.exit(1);
    }
  });

  // Force shutdown after 10 seconds timeout
  setTimeout(() => {
    logger.error("Could not close connections in time, forcefully shutting down");
    process.exit(1);
  }, 10000);
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
