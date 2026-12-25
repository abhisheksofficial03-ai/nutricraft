import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/session";
import { getOrderById } from "@/services/order.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const order = await getOrderById(id, auth.user);
    if (!order) {
      return apiError({ code: "NOT_FOUND", message: "Order not found." }, 404);
    }
    return apiSuccess({ order });
  } catch {
    return apiError(
      { code: "ORDER_FETCH_FAILED", message: "Could not load order details." },
      500
    );
  }
}
