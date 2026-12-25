import { apiError, apiSuccess } from "@/lib/api-response";
import { requireAuth, requireRole } from "@/lib/auth/session";
import { createOrderSchema } from "@/lib/validation/order";
import { createOrder, listOrdersForUser } from "@/services/order.service";

export async function GET() {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const orders = await listOrdersForUser(auth.user);
    return apiSuccess({ orders });
  } catch {
    return apiError(
      { code: "ORDERS_FETCH_FAILED", message: "Could not load orders." },
      500
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["CUSTOMER", "ADMIN"]);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid order request.",
        },
        400
      );
    }

    const result = await createOrder(parsed.data, auth.user);
    if (!result.ok) {
      return apiError({ code: "ORDER_CREATE_FAILED", message: result.message }, result.status);
    }
    return apiSuccess({ order: result.order }, 201);
  } catch {
    return apiError(
      { code: "ORDER_CREATE_FAILED", message: "Could not place order." },
      500
    );
  }
}
