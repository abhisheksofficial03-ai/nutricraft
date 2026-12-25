import postgres, { type PostgresClient } from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import { Client } from "pg";
import { getDatabaseUrl, hasMalformedDatabaseUrl } from "@/lib/env";
import type { Contract } from "@/prisma/contract";
import contractJson from "@/prisma/contract.json" with { type: "json" };
import type { DatabaseHealthState } from "@/types/api";

/**
 * Emitted Prisma ORM 8 contract validated once per server process.
 * Source of truth: `prisma/contract.prisma` (re-emit with `npm run db:emit`).
 */
export const contract = contractFromJson<Contract>(contractJson);

export type NutriCraftDb = PostgresClient<Contract>;

const globalForDb = globalThis as typeof globalThis & {
  __nutricraftDb?: NutriCraftDb;
};

/**
 * Returns a process-wide lazy Prisma ORM 8 PostgreSQL client singleton.
 * Reuses the instance across Next.js development hot reloads to avoid exhausting
 * connection pools. Returns `null` when DATABASE_URL is absent or malformed.
 */
export function getDb(): NutriCraftDb | null {
  const url = getDatabaseUrl();
  if (!url) return null;

  if (!globalForDb.__nutricraftDb) {
    globalForDb.__nutricraftDb = postgres({
      contract,
      url,
      poolOptions: {
        max: process.env.NODE_ENV === "production" ? 10 : 5,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 5_000,
      },
    });
  }

  return globalForDb.__nutricraftDb;
}

/**
 * Performs a bounded, non-leaking connectivity probe against PostgreSQL.
 * Never returns connection strings, hostnames, credentials, or raw error stacks.
 */
export async function checkDatabaseHealth(): Promise<{
  configured: boolean;
  status: DatabaseHealthState;
  message: string;
}> {
  if (hasMalformedDatabaseUrl()) {
    return {
      configured: false,
      status: "unconfigured",
      message: "DATABASE_URL is set but does not use a valid postgresql:// scheme.",
    };
  }

  const url = getDatabaseUrl();
  if (!url) {
    return {
      configured: false,
      status: "unconfigured",
      message: "DATABASE_URL is not configured. Database persistence is inactive.",
    };
  }

  const client = new Client({
    connectionString: url,
    connectionTimeoutMillis: 3_000,
    query_timeout: 3_000,
  });

  try {
    await client.connect();
    await client.query("SELECT 1");
    return {
      configured: true,
      status: "connected",
      message: "PostgreSQL connection verified.",
    };
  } catch {
    return {
      configured: true,
      status: "unavailable",
      message: "PostgreSQL could not be reached with the current configuration.",
    };
  } finally {
    await client.end().catch(() => {
      // Ignore cleanup errors on failed connections.
    });
  }
}
