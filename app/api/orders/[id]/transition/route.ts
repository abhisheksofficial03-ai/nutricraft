import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/session";
import { transitionOrderSchema } from "@/lib/validation/order";
import { transitionOrderStatus } from "@/services/order.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = transitionOrderSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid status transition.",
        },
        400
      );
    }

    const result = await transitionOrderStatus(
      id,
      parsed.data.status,
      auth.user,
      parsed.data.note
    );
    if (!result.ok) {
      return apiError({ code: "TRANSITION_DENIED", message: result.message }, result.status);
    }
    return apiSuccess({ order: result.order });
  } catch {
    return apiError(
      { code: "TRANSITION_FAILED", message: "Could not update order status." },
      500
    );
  }
}
