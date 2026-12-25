import { apiSuccess } from "@/lib/api-response";
import { getHealthStatus } from "@/services/health.service";

/**
 * GET /api/health
 *
 * Reports application status and PostgreSQL configuration/connectivity safely.
 * Returns HTTP 200 when healthy or when running intentionally without DATABASE_URL
 * (status: "degraded", database.status: "unconfigured"), and HTTP 503 when
 * DATABASE_URL is configured but PostgreSQL cannot be reached.
 */
export async function GET() {
  const health = await getHealthStatus();
  const httpStatus = health.database.status === "unavailable" ? 503 : 200;
  return apiSuccess(health, httpStatus);
}
