import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSessionRecord, toPublicUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import type { LoginInput, RegisterInput } from "@/lib/validation/auth";
import type { PublicUser } from "@/types/domain";

export async function registerCustomer(input: RegisterInput): Promise<
  | { ok: true; user: PublicUser; session: { rawToken: string; expiresAt: Date } }
  | { ok: false; code: string; message: string; status: number }
> {
  const db = getDb();
  if (!db) {
    return {
      ok: false,
      code: "DB_UNAVAILABLE",
      message: "Database is not configured.",
      status: 503,
    };
  }

  const email = input.email.trim().toLowerCase();
  const existing = await db.orm.public.User.where({ email }).first();
  if (existing) {
    return {
      ok: false,
      code: "EMAIL_EXISTS",
      message: "An account with this email address already exists.",
      status: 409,
    };
  }

  const passwordHash = await hashPassword(input.password);

  // Public registration ALWAYS creates CUSTOMER role only.
  const created = await db.orm.public.User.create({
    name: input.name.trim(),
    email,
    passwordHash,
    role: "CUSTOMER",
    active: true,
    phone: input.phone?.trim() || null,
    address: input.address?.trim() || null,
  });

  const session = await createSessionRecord(created.id);
  return { ok: true, user: toPublicUser(created), session };
}

export async function authenticateUser(input: LoginInput): Promise<
  | { ok: true; user: PublicUser; session: { rawToken: string; expiresAt: Date } }
  | { ok: false; code: string; message: string; status: number }
> {
  const db = getDb();
  if (!db) {
    return {
      ok: false,
      code: "DB_UNAVAILABLE",
      message: "Database is not configured.",
      status: 503,
    };
  }

  const email = input.email.trim().toLowerCase();
  const user = await db.orm.public.User.where({ email }).first();
  if (!user) {
    return {
      ok: false,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password.",
      status: 401,
    };
  }

  if (!user.active) {
    return {
      ok: false,
      code: "ACCOUNT_DISABLED",
      message: "This account has been deactivated. Contact an administrator.",
      status: 403,
    };
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    return {
      ok: false,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password.",
      status: 401,
    };
  }

  const session = await createSessionRecord(user.id);
  return { ok: true, user: toPublicUser(user), session };
}
