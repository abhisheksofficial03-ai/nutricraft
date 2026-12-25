"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  OrderEventTimeline,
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
import { formatCurrency } from "@/lib/orders/state-machine";
import type { OrderDTO, OrderStatus } from "@/types/domain";

export default function DeliveryDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const allowed = user?.role === "DELIVERY_PARTNER" || user?.role === "ADMIN";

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
          title: "Delivery update denied",
          description: json.error?.message ?? "Transition rejected by server.",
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

  const markCodCollected = async (orderId: string) => {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "COLLECTED" }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { order: OrderDTO };
        error?: { message: string };
      };
      if (!res.ok || !json.ok || !json.data?.order) {
        showToast({
          title: "COD update denied",
          description: json.error?.message ?? "Could not mark payment collected.",
        });
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? json.data!.order : o)));
      showToast({
        title: "COD Payment Collected",
        description: "Simulated cash payment marked collected in PostgreSQL.",
        tone: "success",
      });
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || (allowed && loading)) {
    return (
      <PageHeader
        eyebrow="Delivery Operations"
        title="Delivery Console"
        description="Loading ready pickups and assignments..."
      />
    );
  }

  if (!allowed) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card className="text-center">
          <CardHeader className="space-y-2">
            <Badge variant="warm" className="mx-auto w-fit">
              Delivery Access Only
            </Badge>
            <CardTitle className="text-2xl">Delivery Partner Portal</CardTitle>
            <CardDescription>
              This portal is restricted to <strong>DELIVERY_PARTNER</strong> and{" "}
              <strong>ADMIN</strong> accounts.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-3">
            <Link href="/login" className={buttonStyles({ variant: "primary" })}>
              Sign in as Delivery Partner
            </Link>
            <Link href="/dashboard" className={buttonStyles({ variant: "outline" })}>
              Back to Dashboard
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const available = orders.filter((o) => o.status === "READY_FOR_PICKUP");
  const active = orders.filter((o) =>
    ["ASSIGNED_TO_DELIVERY", "PICKED_UP", "OUT_FOR_DELIVERY"].includes(o.status)
  );
  const completed = orders.filter((o) =>
    ["DELIVERED", "COMPLETED"].includes(o.status)
  );

  const renderDeliveryCard = (order: OrderDTO) => {
    const isBusy = busyId === order.id;
    const needsCod =
      order.payment?.method === "CASH_ON_DELIVERY" &&
      order.payment.status !== "COLLECTED" &&
      order.deliveryPartnerId !== null;

    return (
      <Card key={order.id} className="shadow-[var(--shadow-soft)]">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-primary">
              {order.orderNumber}
            </span>
            <div className="flex flex-wrap gap-1.5">
              <OrderStatusBadge status={order.status} />
              {order.payment ? <PaymentStatusBadge status={order.payment.status} /> : null}
            </div>
          </div>
          <CardTitle className="mt-1 text-lg">{order.recipeSnapshot.title}</CardTitle>
          <CardDescription className="text-xs">
            Drop-off: {order.deliveryAddress} · Customer: {order.customerName}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-2xl bg-surface-muted/60 p-3 text-xs space-y-1">
            <p>
              <span className="text-muted-foreground">Pickup:</span>{" "}
              <span className="font-medium text-foreground">
                {order.delivery?.pickupNote ?? "NutriCraft Studio Kitchen"}
              </span>
            </p>
            <p>
              <span className="text-muted-foreground">Payment:</span>{" "}
              <span className="font-medium text-foreground">
                {order.payment?.method ?? "—"} ({formatCurrency(order.totalCents)})
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {order.status === "READY_FOR_PICKUP" ? (
              <Button
                variant="primary"
                size="sm"
                disabled={isBusy}
                onClick={() =>
                  void advance(order.id, "ASSIGNED_TO_DELIVERY", "Delivery partner accepted route.")
                }
              >
                Accept Delivery
              </Button>
            ) : null}

            {order.status === "ASSIGNED_TO_DELIVERY" ? (
              <Button
                variant="primary"
                size="sm"
                disabled={isBusy}
                onClick={() =>
                  void advance(order.id, "PICKED_UP", "Picked up from kitchen dispatch counter.")
                }
              >
                Mark Picked Up
              </Button>
            ) : null}

            {order.status === "PICKED_UP" ? (
              <Button
                variant="primary"
                size="sm"
                disabled={isBusy}
                onClick={() =>
                  void advance(order.id, "OUT_FOR_DELIVERY", "Partner is en route to customer.")
                }
              >
                Out for Delivery
              </Button>
            ) : null}

            {order.status === "OUT_FOR_DELIVERY" ? (
              <Button
                variant="secondary"
                size="sm"
                disabled={isBusy}
                onClick={() =>
                  void advance(order.id, "DELIVERED", "Order handed off to customer.")
                }
              >
                Mark Delivered
              </Button>
            ) : null}

            {needsCod ? (
              <Button
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={() => void markCodCollected(order.id)}
              >
                Mark COD Collected
              </Button>
            ) : null}
          </div>

          <details className="rounded-xl border border-border px-3 py-2">
            <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
              Event timeline ({order.events.length})
            </summary>
            <div className="mt-3">
              <OrderEventTimeline events={order.events} />
            </div>
          </details>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Delivery Simulation"
        title="Delivery Partner Hub"
        description={`Signed in as ${user?.name}. Accept ready pickups, progress transit milestones, and record simulated Cash on Delivery collections.`}
        actions={
          <Button variant="outline" size="md" onClick={() => void loadOrders()}>
            Refresh Routes
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4">
          <h2 className="font-display text-xl font-medium text-foreground">
            Available for Pickup ({available.length})
          </h2>
          {available.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
              No ready orders awaiting pickup right now.
            </p>
          ) : (
            <div className="space-y-4">{available.map(renderDeliveryCard)}</div>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-medium text-foreground">
            Active Deliveries ({active.length})
          </h2>
          {active.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
              Accept a pickup to start an active delivery run.
            </p>
          ) : (
            <div className="space-y-4">{active.map(renderDeliveryCard)}</div>
          )}
        </section>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-medium text-foreground">
          Completed Deliveries ({completed.length})
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {completed.map(renderDeliveryCard)}
        </div>
      </section>
    </div>
  );
}
