import { apiError, apiSuccess } from "@/lib/api-response";
import { setSessionCookie } from "@/lib/auth/session";
import { registerSchema } from "@/lib/validation/auth";
import { registerCustomer } from "@/services/auth.service";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid registration details.",
        },
        400
      );
    }

    const result = await registerCustomer(parsed.data);
    if (!result.ok) {
      return apiError({ code: result.code, message: result.message }, result.status);
    }

    await setSessionCookie(result.session.rawToken, result.session.expiresAt);
    return apiSuccess({ user: result.user }, 201);
  } catch {
    return apiError(
      { code: "REGISTER_FAILED", message: "Could not complete registration." },
      500
    );
  }
}
