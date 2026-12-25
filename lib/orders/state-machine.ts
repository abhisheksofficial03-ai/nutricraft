import type { OrderStatus, PaymentMethod, PaymentStatus, UserRole } from "@/types/domain";

export const ORDER_STATUS_SEQUENCE: readonly OrderStatus[] = [
  "PLACED",
  "ACCEPTED",
  "COOKING",
  "COOKING_COMPLETED",
  "READY_FOR_PICKUP",
  "ASSIGNED_TO_DELIVERY",
  "PICKED_UP",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "COMPLETED",
] as const;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PLACED: "Order Placed",
  ACCEPTED: "Accepted by Kitchen",
  COOKING: "Cooking",
  COOKING_COMPLETED: "Cooking Completed",
  READY_FOR_PICKUP: "Ready for Pickup",
  ASSIGNED_TO_DELIVERY: "Assigned to Delivery",
  PICKED_UP: "Picked Up",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Pending",
  PAID: "Paid (Simulated)",
  FAILED: "Failed (Simulated)",
  COLLECTED: "Collected (COD)",
};

export interface TransitionRule {
  from: readonly OrderStatus[];
  allowedRoles: readonly UserRole[];
}

export const ORDER_TRANSITION_RULES: Record<OrderStatus, TransitionRule> = {
  PLACED: { from: [], allowedRoles: ["CUSTOMER"] },
  ACCEPTED: { from: ["PLACED"], allowedRoles: ["COOK", "ADMIN"] },
  COOKING: { from: ["ACCEPTED"], allowedRoles: ["COOK", "ADMIN"] },
  COOKING_COMPLETED: { from: ["COOKING"], allowedRoles: ["COOK", "ADMIN"] },
  READY_FOR_PICKUP: { from: ["COOKING_COMPLETED"], allowedRoles: ["COOK", "ADMIN"] },
  ASSIGNED_TO_DELIVERY: {
    from: ["READY_FOR_PICKUP"],
    allowedRoles: ["DELIVERY_PARTNER", "ADMIN"],
  },
  PICKED_UP: {
    from: ["ASSIGNED_TO_DELIVERY"],
    allowedRoles: ["DELIVERY_PARTNER", "ADMIN"],
  },
  OUT_FOR_DELIVERY: {
    from: ["PICKED_UP"],
    allowedRoles: ["DELIVERY_PARTNER", "ADMIN"],
  },
  DELIVERED: {
    from: ["OUT_FOR_DELIVERY"],
    allowedRoles: ["DELIVERY_PARTNER", "ADMIN"],
  },
  COMPLETED: {
    from: ["DELIVERED"],
    allowedRoles: ["CUSTOMER", "ADMIN"],
  },
  CANCELLED: {
    from: ["PLACED", "ACCEPTED"],
    allowedRoles: ["CUSTOMER", "ADMIN"],
  },
};

export function validateOrderTransition(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus,
  actorRole: UserRole
): { ok: true } | { ok: false; message: string } {
  const rule = ORDER_TRANSITION_RULES[nextStatus];
  if (!rule) {
    return { ok: false, message: `Unknown target status: ${nextStatus}` };
  }
  if (!rule.from.includes(currentStatus)) {
    return {
      ok: false,
      message: `Cannot transition order from ${ORDER_STATUS_LABELS[currentStatus]} to ${ORDER_STATUS_LABELS[nextStatus]}.`,
    };
  }
  if (!rule.allowedRoles.includes(actorRole)) {
    return {
      ok: false,
      message: `Role ${actorRole} is not permitted to transition orders to ${ORDER_STATUS_LABELS[nextStatus]}.`,
    };
  }
  return { ok: true };
}

export function getAllowedNextStatuses(
  currentStatus: OrderStatus,
  actorRole: UserRole
): OrderStatus[] {
  return (Object.keys(ORDER_TRANSITION_RULES) as OrderStatus[]).filter((next) => {
    const rule = ORDER_TRANSITION_RULES[next];
    return rule.from.includes(currentStatus) && rule.allowedRoles.includes(actorRole);
  });
}

export function validatePaymentTransition(
  method: PaymentMethod,
  currentStatus: PaymentStatus,
  nextStatus: PaymentStatus,
  actorRole: UserRole
): { ok: true } | { ok: false; message: string } {
  if (method === "ONLINE_PAYMENT") {
    if (nextStatus === "COLLECTED") {
      return {
        ok: false,
        message: "COLLECTED status is only valid for Cash on Delivery orders.",
      };
    }
    if (currentStatus === "PAID") {
      return { ok: false, message: "Online payment has already been completed." };
    }
    if (actorRole !== "CUSTOMER" && actorRole !== "ADMIN") {
      return {
        ok: false,
        message: "Only the customer or an admin can update online payment status.",
      };
    }
    return { ok: true };
  }

  // CASH_ON_DELIVERY
  if (nextStatus !== "COLLECTED") {
    return {
      ok: false,
      message: "Cash on Delivery payments can only transition to COLLECTED.",
    };
  }
  if (currentStatus === "COLLECTED") {
    return { ok: false, message: "Cash on Delivery has already been collected." };
  }
  if (actorRole !== "DELIVERY_PARTNER" && actorRole !== "ADMIN") {
    return {
      ok: false,
      message: "Only a delivery partner or admin can mark COD payment collected.",
    };
  }
  return { ok: true };
}

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}
