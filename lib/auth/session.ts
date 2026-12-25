import { cookies } from "next/headers";
import { apiError } from "@/lib/api-response";
import {
  generateSessionToken,
  getSessionCookieOptions,
  hashSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
} from "@/lib/auth/token";
import { getDb } from "@/lib/db";
import type { PublicUser, UserRole } from "@/types/domain";

export function toPublicUser(user: {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  phone: string | null;
  address: string | null;
  createdAt: Date;
}): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as UserRole,
    active: user.active,
    phone: user.phone,
    address: user.address,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function createSessionRecord(userId: string): Promise<{
  rawToken: string;
  expiresAt: Date;
}> {
  const db = getDb();
  if (!db) throw new Error("Database is not configured.");

  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.orm.public.Session.create({
    userId,
    tokenHash,
    expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date) {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, rawToken, getSessionCookieOptions(expiresAt));
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function deleteSessionByCookie(): Promise<void> {
  const db = getDb();
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || !db) return;

  const tokenHash = hashSessionToken(rawToken);
  await db.orm.public.Session.where({ tokenHash }).deleteAll();
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  try {
    const db = getDb();
    if (!db) return null;

    const store = await cookies();
    const rawToken = store.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const tokenHash = hashSessionToken(rawToken);
    const session = await db.orm.public.Session.where({ tokenHash })
      .include("user")
      .first();

    if (!session || !session.user) return null;

    if (session.expiresAt.getTime() <= Date.now()) {
      await db.orm.public.Session.where({ id: session.id }).deleteAll();
      return null;
    }

    if (!session.user.active) {
      return null;
    }

    return toPublicUser(session.user);
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<
  { user: PublicUser; response?: never } | { user?: never; response: Response }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      response: apiError(
        {
          code: "AUTH_REQUIRED",
          message: "Please sign in to access this resource.",
        },
        401
      ),
    };
  }
  return { user };
}

export async function requireRole(
  allowedRoles: readonly UserRole[]
): Promise<
  { user: PublicUser; response?: never } | { user?: never; response: Response }
> {
  const result = await requireAuth();
  if (result.response) return result;

  if (!allowedRoles.includes(result.user.role)) {
    return {
      response: apiError(
        {
          code: "FORBIDDEN",
          message: "You do not have permission to perform this action.",
        },
        403
      ),
    };
  }

  return result;
}
