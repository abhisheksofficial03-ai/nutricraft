import { z } from "zod";

/**
 * Server-only environment helpers.
 * Never import this module from Client Components.
 */

const databaseUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) =>
      value.startsWith("postgresql://") || value.startsWith("postgres://"),
    {
      message:
        "DATABASE_URL must use the postgresql:// or postgres:// scheme.",
    }
  );

export function getDatabaseUrl(): string | null {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return null;

  const parsed = databaseUrlSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export function isDatabaseConfigured(): boolean {
  return getDatabaseUrl() !== null;
}

export function hasMalformedDatabaseUrl(): boolean {
  const raw = process.env.DATABASE_URL?.trim();
  return Boolean(raw) && getDatabaseUrl() === null;
}

export function getRuntimeEnvironment(): string {
  return process.env.NODE_ENV ?? "development";
}
