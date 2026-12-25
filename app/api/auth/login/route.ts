import { apiError, apiSuccess } from "@/lib/api-response";
import { setSessionCookie } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation/auth";
import { authenticateUser } from "@/services/auth.service";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid login details.",
        },
        400
      );
    }

    const result = await authenticateUser(parsed.data);
    if (!result.ok) {
      return apiError({ code: result.code, message: result.message }, result.status);
    }

    await setSessionCookie(result.session.rawToken, result.session.expiresAt);
    return apiSuccess({ user: result.user }, 200);
  } catch {
    return apiError(
      { code: "LOGIN_FAILED", message: "Could not sign in. Please try again." },
      500
    );
  }
}
