import { apiError, apiSuccess } from "@/lib/api-response";
import { requireRole, toPublicUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { updateUserStatusSchema } from "@/lib/validation/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateUserStatusSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        { code: "VALIDATION_ERROR", message: "Provide a valid active boolean." },
        400
      );
    }

    if (id === auth.user.id && !parsed.data.active) {
      return apiError(
        { code: "SELF_DEACTIVATE", message: "You cannot deactivate your own admin account." },
        400
      );
    }

    const db = getDb();
    if (!db) return apiError({ code: "DB_UNAVAILABLE", message: "Database unavailable." }, 503);

    const updated = await db.orm.public.User.where({ id }).updateFirst({
      active: parsed.data.active,
    });
    if (!updated) {
      return apiError({ code: "NOT_FOUND", message: "User not found." }, 404);
    }

    if (!parsed.data.active) {
      await db.orm.public.Session.where({ userId: id }).deleteAll();
    }

    return apiSuccess({ user: toPublicUser(updated) });
  } catch {
    return apiError(
      { code: "USER_UPDATE_FAILED", message: "Could not update user status." },
      500
    );
  }
}
