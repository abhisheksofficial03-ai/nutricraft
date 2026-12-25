import { checkDatabaseHealth } from "@/lib/db";
import { getRuntimeEnvironment } from "@/lib/env";
import type { HealthCheckPayload } from "@/types/api";

/**
 * Aggregates application and database health status without exposing secrets,
 * internal paths, hostnames, or raw database diagnostics.
 */
export async function getHealthStatus(): Promise<HealthCheckPayload> {
  const database = await checkDatabaseHealth();

  return {
    service: "nutricraft",
    status: database.status === "connected" ? "ok" : "degraded",
    environment: getRuntimeEnvironment(),
    database,
  };
}
