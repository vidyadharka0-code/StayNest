import { checkDatabaseConnection, prisma } from "../config/prisma.js";
import { env } from "../config/env.js";

export interface HealthCheckResult {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
  system: {
    nodeVersion: string;
    memoryUsageMB: number;
  };
  database: {
    status: "connected" | "disconnected";
    latencyMs: number;
    serverVersion?: string;
    details?: {
      properties: number;
      floors: number;
      rooms: number;
      beds: number;
    };
    error?: string;
  };
}

export async function getHealthStatus(): Promise<HealthCheckResult> {
  const dbHealth = await checkDatabaseConnection();

  let details: { properties: number; floors: number; rooms: number; beds: number } | undefined;

  if (dbHealth.connected) {
    try {
      const [properties, floors, rooms, beds] = await Promise.all([
        prisma.property.count(),
        prisma.floor.count(),
        prisma.room.count(),
        prisma.bed.count(),
      ]);
      details = { properties, floors, rooms, beds };
    } catch {
      // Non-critical metric retrieval failure
    }
  }

  const isHealthy = dbHealth.connected;
  const status: HealthCheckResult["status"] = isHealthy ? "healthy" : "unhealthy";

  return {
    status,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: env.NODE_ENV,
    system: {
      nodeVersion: process.version,
      memoryUsageMB: Math.round((process.memoryUsage().heapUsed / 1024 / 1024) * 100) / 100,
    },
    database: {
      status: dbHealth.connected ? "connected" : "disconnected",
      latencyMs: dbHealth.latencyMs,
      serverVersion: dbHealth.version,
      details,
      error: dbHealth.error,
    },
  };
}
