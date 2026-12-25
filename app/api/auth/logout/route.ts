import { apiSuccess } from "@/lib/api-response";
import { clearSessionCookie, deleteSessionByCookie } from "@/lib/auth/session";

export async function POST() {
  try {
    await deleteSessionByCookie();
  } catch {
    // Always clear cookie even if session record was already removed.
  }
  await clearSessionCookie();
  return apiSuccess({ loggedOut: true });
}
