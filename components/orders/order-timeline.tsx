"use client";

import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_SEQUENCE,
  PAYMENT_STATUS_LABELS,
} from "@/lib/orders/state-machine";
import type { OrderEventDTO, OrderStatus, PaymentStatus } from "@/types/domain";

export function getOrderBadgeVariant(status: OrderStatus): BadgeVariant {
  switch (status) {
    case "COMPLETED":
    case "DELIVERED":
    case "READY_FOR_PICKUP":
      return "secondary";
    case "CANCELLED":
      return "muted";
    case "COOKING":
    case "COOKING_COMPLETED":
    case "OUT_FOR_DELIVERY":
      return "warm";
    default:
      return "primary";
  }
}

export function getPaymentBadgeVariant(status: PaymentStatus): BadgeVariant {
  switch (status) {
    case "PAID":
    case "COLLECTED":
      return "secondary";
    case "FAILED":
      return "primary";
    default:
      return "warm";
  }
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge variant={getOrderBadgeVariant(status)}>
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge variant={getPaymentBadgeVariant(status)}>
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function OrderProgressStepper({ status }: { status: OrderStatus }) {
  if (status === "CANCELLED") {
    return (
      <div className="rounded-2xl border border-border bg-surface-muted/70 px-4 py-3 text-xs font-medium text-muted-foreground">
        Order was cancelled before completion.
      </div>
    );
  }

  const currentIdx = ORDER_STATUS_SEQUENCE.indexOf(status);
  const compactStages: Array<{ label: string; keys: OrderStatus[] }> = [
    { label: "Placed", keys: ["PLACED"] },
    { label: "Kitchen", keys: ["ACCEPTED", "COOKING", "COOKING_COMPLETED"] },
    { label: "Ready", keys: ["READY_FOR_PICKUP"] },
    { label: "Delivery", keys: ["ASSIGNED_TO_DELIVERY", "PICKED_UP", "OUT_FOR_DELIVERY"] },
    { label: "Delivered", keys: ["DELIVERED", "COMPLETED"] },
  ];

  return (
    <ol className="grid grid-cols-5 gap-2" aria-label="Order progress">
      {compactStages.map((stage) => {
        const stageMaxIdx = Math.max(
          ...stage.keys.map((k) => ORDER_STATUS_SEQUENCE.indexOf(k))
        );
        const stageMinIdx = Math.min(
          ...stage.keys.map((k) => ORDER_STATUS_SEQUENCE.indexOf(k))
        );
        const done = currentIdx >= stageMaxIdx;
        const active = currentIdx >= stageMinIdx && currentIdx <= stageMaxIdx && !done;

        return (
          <li key={stage.label} className="space-y-1.5">
            <div
              className={cn(
                "h-2 w-full rounded-full transition-colors",
                done
                  ? "bg-secondary"
                  : active
                  ? "bg-primary"
                  : "bg-surface-muted"
              )}
            />
            <p
              className={cn(
                "text-center text-[11px] font-medium",
                done
                  ? "text-secondary"
                  : active
                  ? "text-primary font-semibold"
                  : "text-muted-foreground"
              )}
            >
              {stage.label}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderEventTimeline({ events }: { events: OrderEventDTO[] }) {
  if (events.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">No events recorded yet.</p>
    );
  }

  return (
    <ol className="relative space-y-3 border-l border-border pl-4">
      {events.map((ev, idx) => {
        const isLast = idx === events.length - 1;
        const time = new Date(ev.createdAt).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        });

        return (
          <li key={ev.id} className="relative">
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-surface",
                isLast ? "bg-primary" : "bg-secondary"
              )}
            />
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">
                {ORDER_STATUS_LABELS[ev.status]}
              </p>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {time}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {ev.actorName} ({ev.actorRole})
              {ev.note ? ` — ${ev.note}` : ""}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
