import { apiError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/session";
import { assignStaffSchema } from "@/lib/validation/order";
import { assignOrderStaff } from "@/services/order.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = assignStaffSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        { code: "VALIDATION_ERROR", message: "Invalid assignment payload." },
        400
      );
    }

    const result = await assignOrderStaff(id, parsed.data, auth.user);
    if (!result.ok) {
      return apiError({ code: "ASSIGN_FAILED", message: result.message }, result.status);
    }
    return apiSuccess({ order: result.order });
  } catch {
    return apiError(
      { code: "ASSIGN_FAILED", message: "Could not update order assignment." },
      500
    );
  }
}
