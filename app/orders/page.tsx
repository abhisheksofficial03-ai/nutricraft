"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  OrderEventTimeline,
  OrderProgressStepper,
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
import type { OrderDTO, OrderStatus, PaymentStatus } from "@/types/domain";

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (!res.ok) {
        setOrders([]);
        return;
      }
      const json = (await res.json()) as {
        ok: boolean;
        data?: { orders: OrderDTO[] };
      };
      const list = json.ok ? (json.data?.orders ?? []) : [];
      setOrders(list);
      if (list.length > 0 && !expandedId) {
        setExpandedId(list[0]!.id);
      }
    } finally {
      setLoading(false);
    }
  }, [expandedId]);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;
    fetch("/api/orders", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; data?: { orders: OrderDTO[] } } | null) => {
        if (!active) return;
        const list = json?.ok ? (json.data?.orders ?? []) : [];
        setOrders(list);
        if (list.length > 0) setExpandedId((prev) => prev ?? list[0]!.id);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const handleTransition = async (orderId: string, status: OrderStatus, note?: string) => {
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
          title: "Action blocked",
          description: json.error?.message ?? "Could not update order.",
        });
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? json.data!.order : o)));
      showToast({
        title: `Order ${json.data.order.orderNumber} updated`,
        description: `Status is now ${status}.`,
        tone: "success",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handlePayment = async (orderId: string, status: PaymentStatus) => {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { order: OrderDTO };
        error?: { message: string };
      };
      if (!res.ok || !json.ok || !json.data?.order) {
        showToast({
          title: "Payment update denied",
          description: json.error?.message ?? "Could not update payment status.",
        });
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? json.data!.order : o)));
      showToast({
        title: `Simulated payment: ${status}`,
        description: "Recorded in PostgreSQL payment history.",
        tone: status === "FAILED" ? "info" : "success",
      });
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || (Boolean(user) && loading)) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Order Tracking"
          title="My Orders"
          description="Loading your live orders from PostgreSQL..."
        />
        <div className="grid gap-4">
          <div className="h-44 animate-pulse rounded-3xl border border-border bg-surface" />
          <div className="h-44 animate-pulse rounded-3xl border border-border bg-surface" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card className="text-center">
          <CardHeader className="space-y-2">
            <Badge variant="primary" className="mx-auto w-fit">
              Sign In Required
            </Badge>
            <CardTitle className="text-2xl">Track your NutriCraft orders</CardTitle>
            <CardDescription>
              Orders belong to authenticated accounts. Sign in to view live order
              status, timelines, and simulated payment transactions.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-3">
            <Link href="/login" className={buttonStyles({ variant: "primary" })}>
              Sign in
            </Link>
            <Link href="/register" className={buttonStyles({ variant: "outline" })}>
              Create Account
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Live PostgreSQL Tracking"
        title="Orders & Tracking"
        description="Follow every meal from kitchen preparation to doorstep delivery. Each order preserves an immutable snapshot of its recipe and nutrition."
        actions={
          <div className="flex gap-2.5">
            <Button variant="outline" size="md" onClick={() => void loadOrders()}>
              Refresh
            </Button>
            <Link
              href="/kitchen"
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              Build in Virtual Kitchen
            </Link>
          </div>
        }
      />

      {orders.length === 0 ? (
        <Card className="border-dashed text-center">
          <CardContent className="py-16">
            <h2 className="font-display text-2xl font-medium text-foreground">
              No orders yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Create a custom meal in the Virtual Kitchen or order any recipe from
              the library to watch the live workflow in action.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link href="/kitchen" className={buttonStyles({ variant: "primary" })}>
                Open Virtual Kitchen
              </Link>
              <Link href="/recipes" className={buttonStyles({ variant: "outline" })}>
                Browse Recipes
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const expanded = expandedId === order.id;
            const isBusy = busyId === order.id;
            const canCancel =
              (order.status === "PLACED" || order.status === "ACCEPTED") &&
              (user.role === "CUSTOMER" || user.role === "ADMIN");
            const canComplete =
              order.status === "DELIVERED" &&
              (user.role === "CUSTOMER" || user.role === "ADMIN");
            const canPayOnline =
              order.payment?.method === "ONLINE_PAYMENT" &&
              order.payment.status !== "PAID" &&
              (user.role === "CUSTOMER" || user.role === "ADMIN");

            return (
              <Card key={order.id} className="overflow-hidden shadow-[var(--shadow-card)]">
                <div className="flex flex-col gap-4 border-b border-border/70 bg-surface-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface-muted">
                      <Image
                        src={order.recipeSnapshot.imagePath || "/images/recipe-quinoa-bowl.jpg"}
                        alt={order.recipeSnapshot.title}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {order.orderNumber}
                        </span>
                        <OrderStatusBadge status={order.status} />
                        {order.payment ? (
                          <PaymentStatusBadge status={order.payment.status} />
                        ) : null}
                      </div>
                      <h2 className="mt-1 font-display text-xl font-medium text-foreground">
                        {order.recipeSnapshot.title}
                      </h2>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {order.servings} servings · Total {formatCurrency(order.totalCents)} ·{" "}
                        {order.recipeSnapshot.nutritionPerServing.calories ?? "—"} kcal/serv.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedId(expanded ? null : order.id)}
                    >
                      {expanded ? "Hide Details" : "View Timeline"}
                    </Button>
                    {canCancel ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() =>
                          void handleTransition(order.id, "CANCELLED", "Cancelled by customer.")
                        }
                      >
                        Cancel
                      </Button>
                    ) : null}
                    {canComplete ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() =>
                          void handleTransition(
                            order.id,
                            "COMPLETED",
                            "Customer confirmed receipt."
                          )
                        }
                      >
                        Confirm Completed
                      </Button>
                    ) : null}
                  </div>
                </div>

                <CardContent className="space-y-5 pt-5">
                  <OrderProgressStepper status={order.status} />

                  {/* Simulated Payment Controls */}
                  {canPayOnline ? (
                    <div className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-primary-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold text-primary uppercase tracking-wider">
                          Prototype Payment Simulation
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          Amount due: {formatCurrency(order.totalCents)} (Ref:{" "}
                          {order.payment?.referenceCode})
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handlePayment(order.id, "PAID")}
                        >
                          Pay Now (Mark Paid)
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handlePayment(order.id, "FAILED")}
                        >
                          Simulate Failed
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  {expanded ? (
                    <div className="grid gap-6 border-t border-border/70 pt-5 lg:grid-cols-12">
                      <div className="space-y-4 lg:col-span-7">
                        <h3 className="text-sm font-semibold text-foreground">
                          Order Event Timeline
                        </h3>
                        <OrderEventTimeline events={order.events} />
                      </div>

                      <div className="space-y-4 lg:col-span-5">
                        <div className="rounded-2xl bg-surface-muted/60 p-4">
                          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Immutable Recipe Snapshot
                          </h3>
                          <ul className="mt-2.5 space-y-1.5 text-xs text-foreground">
                            {order.recipeSnapshot.ingredients.map((ing, idx) => (
                              <li key={`${ing.ingredientId}-${idx}`} className="flex justify-between gap-2">
                                <span>{ing.name}</span>
                                <span className="font-medium text-muted-foreground tabular-nums">
                                  {ing.quantity} {ing.unit}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-2xl border border-border p-4 text-xs space-y-1.5">
                          <p>
                            <span className="text-muted-foreground">Delivery Address:</span>{" "}
                            <span className="font-medium text-foreground">
                              {order.deliveryAddress}
                            </span>
                          </p>
                          <p>
                            <span className="text-muted-foreground">Payment Method:</span>{" "}
                            <span className="font-medium text-foreground">
                              {order.payment?.method ?? "—"} (Simulated)
                            </span>
                          </p>
                          <p>
                            <span className="text-muted-foreground">Kitchen Lead:</span>{" "}
                            <span className="font-medium text-foreground">
                              {order.cookName ?? "Awaiting cook acceptance"}
                            </span>
                          </p>
                          <p>
                            <span className="text-muted-foreground">Delivery Partner:</span>{" "}
                            <span className="font-medium text-foreground">
                              {order.deliveryPartnerName ?? "Awaiting dispatch assignment"}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
