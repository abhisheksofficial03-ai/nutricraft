import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/session";
import { updatePaymentSchema } from "@/lib/validation/order";
import { updateOrderPayment } from "@/services/order.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updatePaymentSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        { code: "VALIDATION_ERROR", message: "Invalid payment status." },
        400
      );
    }

    const result = await updateOrderPayment(id, parsed.data.status, auth.user);
    if (!result.ok) {
      return apiError({ code: "PAYMENT_DENIED", message: result.message }, result.status);
    }
    return apiSuccess({ order: result.order });
  } catch {
    return apiError(
      { code: "PAYMENT_UPDATE_FAILED", message: "Could not update payment status." },
      500
    );
  }
}
