"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/orders/order-timeline";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { useToast } from "@/components/ui/toast";
import type { OrderDTO, OrderStatus } from "@/types/domain";

export default function CookDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const allowed = user?.role === "COOK" || user?.role === "ADMIN";

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok: boolean;
        data?: { orders: OrderDTO[] };
      };
      if (json.ok) setOrders(json.data?.orders ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !allowed) return;
    let active = true;
    fetch("/api/orders", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; data?: { orders: OrderDTO[] } } | null) => {
        if (active && json?.ok) setOrders(json.data?.orders ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, allowed]);

  const advance = async (orderId: string, status: OrderStatus, note: string) => {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, note }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { order: OrderDTO };
        error?: { message: string };
      };
      if (!res.ok || !json.ok || !json.data?.order) {
        showToast({
          title: "Could not advance order",
          description: json.error?.message ?? "Transition denied by server.",
        });
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? json.data!.order : o)));
      showToast({
        title: `${json.data.order.orderNumber} → ${status}`,
        description: note,
        tone: "success",
      });
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || (allowed && loading)) {
    return (
      <PageHeader
        eyebrow="Kitchen Operations"
        title="Kitchen Queue"
        description="Loading live cooking queue..."
      />
    );
  }

  if (!allowed) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card className="text-center">
          <CardHeader className="space-y-2">
            <Badge variant="warm" className="mx-auto w-fit">
              Staff Access Only
            </Badge>
            <CardTitle className="text-2xl">Kitchen Staff Portal</CardTitle>
            <CardDescription>
              This portal is restricted to <strong>COOK</strong> and{" "}
              <strong>ADMIN</strong> accounts. Server-side APIs enforce this
              permission regardless of UI navigation.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-3">
            <Link href="/login" className={buttonStyles({ variant: "primary" })}>
              Sign in as Cook
            </Link>
            <Link href="/dashboard" className={buttonStyles({ variant: "outline" })}>
              Back to Dashboard
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const incoming = orders.filter((o) => o.status === "PLACED");
  const activeCooking = orders.filter((o) =>
    ["ACCEPTED", "COOKING", "COOKING_COMPLETED"].includes(o.status)
  );
  const ready = orders.filter((o) => o.status === "READY_FOR_PICKUP");
  const historical = orders.filter((o) =>
    ["ASSIGNED_TO_DELIVERY", "PICKED_UP", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"].includes(
      o.status
    )
  );

  const renderOrderTicket = (order: OrderDTO) => {
    const isBusy = busyId === order.id;

    return (
      <Card key={order.id} className="flex flex-col border-border bg-surface shadow-[var(--shadow-soft)]">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-primary">
              {order.orderNumber}
            </span>
            <OrderStatusBadge status={order.status} />
          </div>
          <CardTitle className="mt-1 text-lg">{order.recipeSnapshot.title}</CardTitle>
          <CardDescription className="text-xs">
            Customer: {order.customerName} · {order.servings} servings ·{" "}
            {order.recipeSnapshot.nutritionPerServing.calories ?? "—"} kcal/serv.
          </CardDescription>
        </CardHeader>

        <CardContent className="mt-auto space-y-4">
          <div className="rounded-2xl bg-surface-muted/65 p-3">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Prep Ingredients
            </p>
            <ul className="mt-1.5 space-y-1 text-xs text-foreground">
              {order.recipeSnapshot.ingredients.map((ing, i) => (
                <li key={`${ing.ingredientId}-${i}`} className="flex justify-between gap-2">
                  <span className="truncate">{ing.name}</span>
                  <span className="shrink-0 font-medium text-muted-foreground tabular-nums">
                    {ing.quantity} {ing.unit}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {order.payment ? <PaymentStatusBadge status={order.payment.status} /> : null}
            <span className="text-muted-foreground">{order.cookName ?? "Unassigned"}</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {order.status === "PLACED" ? (
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                disabled={isBusy}
                onClick={() => void advance(order.id, "ACCEPTED", "Order accepted by kitchen.")}
              >
                Accept Order
              </Button>
            ) : null}

            {order.status === "ACCEPTED" ? (
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                disabled={isBusy}
                onClick={() => void advance(order.id, "COOKING", "Preparation and cooking started.")}
              >
                Start Cooking
              </Button>
            ) : null}

            {order.status === "COOKING" ? (
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                disabled={isBusy}
                onClick={() =>
                  void advance(order.id, "COOKING_COMPLETED", "Cooking completed and plated.")
                }
              >
                Cooking Completed
              </Button>
            ) : null}

            {order.status === "COOKING_COMPLETED" ? (
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                disabled={isBusy}
                onClick={() =>
                  void advance(order.id, "READY_FOR_PICKUP", "Packed and ready for delivery partner.")
                }
              >
                Mark Ready for Pickup
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Kitchen Staff Operations"
        title="Kitchen Queue"
        description={`Signed in as ${user?.name}. Accept incoming dishes, progress cooking states, and hand off packed orders to delivery.`}
        actions={
          <Button variant="outline" size="md" onClick={() => void loadOrders()}>
            Refresh Queue
          </Button>
        }
      />

      {/* Workload Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Incoming
            </p>
            <p className="mt-1 font-display text-3xl font-medium text-primary tabular-nums">
              {incoming.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              In Kitchen
            </p>
            <p className="mt-1 font-display text-3xl font-medium text-accent-warm tabular-nums">
              {activeCooking.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Ready for Pickup
            </p>
            <p className="mt-1 font-display text-3xl font-medium text-secondary tabular-nums">
              {ready.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Dispatched / Done
            </p>
            <p className="mt-1 font-display text-3xl font-medium text-foreground tabular-nums">
              {historical.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 3-Column Live Board */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4">
          <h2 className="font-display text-xl font-medium text-foreground">
            Incoming ({incoming.length})
          </h2>
          {incoming.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              No new orders waiting.
            </p>
          ) : (
            <div className="space-y-4">{incoming.map(renderOrderTicket)}</div>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-medium text-foreground">
            Active Cooking ({activeCooking.length})
          </h2>
          {activeCooking.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              No orders currently cooking.
            </p>
          ) : (
            <div className="space-y-4">{activeCooking.map(renderOrderTicket)}</div>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-medium text-foreground">
            Ready for Pickup ({ready.length})
          </h2>
          {ready.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              No orders waiting for pickup.
            </p>
          ) : (
            <div className="space-y-4">{ready.map(renderOrderTicket)}</div>
          )}
        </section>
      </div>
    </div>
  );
}
