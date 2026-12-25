"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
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
import { cn } from "@/lib/cn";
import { formatCurrency } from "@/lib/orders/state-machine";
import type {
  IngredientDTO,
  OrderDTO,
  PublicUser,
  RecipeDTO,
} from "@/types/domain";

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    customers: number;
    cooks: number;
    deliveryPartners: number;
    totalIngredients: number;
    activeIngredients: number;
    totalRecipes: number;
    totalOrders: number;
    activeOrders: number;
    paidOrders: number;
    simulatedRevenueCents: number;
  };
  users: PublicUser[];
  ingredients: IngredientDTO[];
  recipes: RecipeDTO[];
  orders: OrderDTO[];
}

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<"orders" | "users" | "ingredients" | "recipes">("orders");
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  // Add ingredient form
  const [ingName, setIngName] = useState("");
  const [ingCategory, setIngCategory] = useState("produce");
  const [ingCalories, setIngCalories] = useState("");
  const [ingProtein, setIngProtein] = useState("");
  const [ingCarbs, setIngCarbs] = useState("");
  const [ingFat, setIngFat] = useState("");

  const isAdmin = user?.role === "ADMIN";

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { ok: boolean; data?: AdminOverviewData };
      if (json.ok && json.data) setData(json.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; data?: AdminOverviewData } | null) => {
        if (active && json?.ok && json.data) setData(json.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, isAdmin]);

  const toggleUser = async (target: PublicUser) => {
    const res = await fetch(`/api/admin/users/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !target.active }),
    });
    const json = (await res.json()) as { ok: boolean; error?: { message: string } };
    if (!res.ok || !json.ok) {
      showToast({ title: "Denied", description: json.error?.message ?? "Could not update user." });
      return;
    }
    showToast({
      title: `User ${target.active ? "deactivated" : "activated"}`,
      description: target.email,
      tone: "success",
    });
    void loadOverview();
  };

  const assignStaff = async (
    orderId: string,
    payload: { cookId?: string; deliveryPartnerId?: string }
  ) => {
    const res = await fetch(`/api/admin/orders/${orderId}/assign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      showToast({ title: "Assignment failed", description: "Please try again." });
      return;
    }
    showToast({
      title: "Staff assignment saved",
      description: "Recorded in order event audit log.",
      tone: "success",
    });
    void loadOverview();
  };

  const toggleIngredient = async (ing: IngredientDTO) => {
    const res = await fetch(`/api/ingredients/${ing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !ing.active }),
    });
    if (!res.ok) {
      showToast({ title: "Update failed", description: "Could not update ingredient." });
      return;
    }
    void loadOverview();
  };

  const handleAddIngredient = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = await fetch("/api/ingredients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: ingName,
        category: ingCategory,
        defaultUnit: "g",
        colorHex: "#68b888",
        nutrition: {
          referenceAmount: "100",
          referenceUnit: "g",
          calories: ingCalories || null,
          proteinGrams: ingProtein || null,
          carbsGrams: ingCarbs || null,
          fatGrams: ingFat || null,
          source: "Admin Demo Entry",
        },
      }),
    });
    const json = (await res.json()) as { ok: boolean; error?: { message: string } };
    if (!res.ok || !json.ok) {
      showToast({ title: "Failed", description: json.error?.message ?? "Could not add ingredient." });
      return;
    }
    setIngName("");
    setIngCalories("");
    setIngProtein("");
    setIngCarbs("");
    setIngFat("");
    showToast({ title: "Ingredient added", description: "Available in Virtual Kitchen immediately.", tone: "success" });
    void loadOverview();
  };

  const deleteRecipe = async (recipeId: string) => {
    const res = await fetch(`/api/recipes/${recipeId}`, { method: "DELETE" });
    if (!res.ok) {
      showToast({ title: "Delete failed", description: "Could not delete recipe." });
      return;
    }
    showToast({ title: "Recipe deleted", tone: "success" });
    void loadOverview();
  };

  if (authLoading || (isAdmin && loading)) {
    return (
      <PageHeader
        eyebrow="Administration"
        title="Admin Console"
        description="Loading platform overview from PostgreSQL..."
      />
    );
  }

  if (!isAdmin || !data) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card className="text-center">
          <CardHeader className="space-y-2">
            <Badge variant="primary" className="mx-auto w-fit">
              403 Restricted
            </Badge>
            <CardTitle className="text-2xl">Administrator Access Only</CardTitle>
            <CardDescription>
              This management console and its backing `/api/admin/*` routes are
              strictly locked to the <strong>ADMIN</strong> role on the server.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-3">
            <Link href="/login" className={buttonStyles({ variant: "primary" })}>
              Sign in as Admin
            </Link>
            <Link href="/dashboard" className={buttonStyles({ variant: "outline" })}>
              Return to Dashboard
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const cooks = data.users.filter((u) => u.role === "COOK" && u.active);
  const drivers = data.users.filter((u) => u.role === "DELIVERY_PARTNER" && u.active);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Platform Operations"
        title="Admin Console"
        description="Monitor users, recipes, Virtual Kitchen pantry ingredients, live orders, simulated payments, and complete audit event history."
        actions={
          <Button variant="outline" size="md" onClick={() => void loadOverview()}>
            Refresh Data
          </Button>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Users", value: data.stats.totalUsers, sub: `${data.stats.customers} customers · ${data.stats.cooks} cooks · ${data.stats.deliveryPartners} delivery` },
          { label: "Orders", value: data.stats.totalOrders, sub: `${data.stats.activeOrders} active in workflow` },
          { label: "Simulated Revenue", value: formatCurrency(data.stats.simulatedRevenueCents), sub: `${data.stats.paidOrders} paid/collected` },
          { label: "Catalog", value: `${data.stats.activeIngredients}/${data.stats.totalIngredients}`, sub: `${data.stats.totalRecipes} recipes persisted` },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="pt-5">
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {stat.label}
              </p>
              <p className="mt-1 font-display text-3xl font-medium text-foreground tabular-nums">
                {stat.value}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">{stat.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(["orders", "users", "ingredients", "recipes"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "rounded-full border px-4 py-2 text-xs font-semibold capitalize transition-colors cursor-pointer",
              tab === key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-muted-foreground hover:text-foreground"
            )}
          >
            {key}
          </button>
        ))}
      </div>

      {tab === "orders" ? (
        <div className="space-y-4">
          {data.orders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-primary">
                      {order.orderNumber}
                    </span>
                    <OrderStatusBadge status={order.status} />
                    {order.payment ? <PaymentStatusBadge status={order.payment.status} /> : null}
                  </div>
                  <span className="text-sm font-semibold text-foreground tabular-nums">
                    {formatCurrency(order.totalCents)}
                  </span>
                </div>
                <CardTitle className="mt-1 text-lg">{order.recipeSnapshot.title}</CardTitle>
                <CardDescription className="text-xs">
                  Customer: {order.customerName} ({order.customerEmail}) · {order.deliveryAddress}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-3">
                  <label className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground">Cook:</span>
                    <select
                      value={order.cookId ?? ""}
                      onChange={(e) => {
                        if (e.target.value) void assignStaff(order.id, { cookId: e.target.value });
                      }}
                      className="rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
                    >
                      <option value="">Unassigned</option>
                      {cooks.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground">Delivery:</span>
                    <select
                      value={order.deliveryPartnerId ?? ""}
                      onChange={(e) => {
                        if (e.target.value) {
                          void assignStaff(order.id, { deliveryPartnerId: e.target.value });
                        }
                      }}
                      className="rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
                    >
                      <option value="">Unassigned</option>
                      {drivers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <details className="rounded-xl border border-border px-3 py-2">
                  <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
                    Audit event history ({order.events.length})
                  </summary>
                  <div className="mt-3">
                    <OrderEventTimeline events={order.events} />
                  </div>
                </details>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {tab === "users" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted/60 text-xs font-semibold text-muted-foreground uppercase">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-medium text-foreground">{u.name}</td>
                    <td className="px-5 py-3 text-muted-foreground">{u.email}</td>
                    <td className="px-5 py-3">
                      <Badge variant="outline">{u.role}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={u.active ? "secondary" : "muted"}>
                        {u.active ? "Active" : "Disabled"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={u.id === user?.id}
                        onClick={() => void toggleUser(u)}
                      >
                        {u.active ? "Deactivate" : "Activate"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {tab === "ingredients" ? (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle className="text-lg">Add Pantry Ingredient</CardTitle>
              <CardDescription>
                Values are per 100 g reference. Leave blanks to keep unknown values NULL.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddIngredient} className="space-y-3">
                <input
                  required
                  placeholder="Ingredient name (e.g., Sweet Corn)"
                  value={ingName}
                  onChange={(e) => setIngName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
                />
                <select
                  value={ingCategory}
                  onChange={(e) => setIngCategory(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
                >
                  {["produce", "protein", "grain", "dairy", "fruit", "fat", "spice"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="any"
                    placeholder="kcal / 100g"
                    value={ingCalories}
                    onChange={(e) => setIngCalories(e.target.value)}
                    className="h-9 rounded-xl border border-border bg-background px-3 text-xs"
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Protein (g)"
                    value={ingProtein}
                    onChange={(e) => setIngProtein(e.target.value)}
                    className="h-9 rounded-xl border border-border bg-background px-3 text-xs"
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Carbs (g)"
                    value={ingCarbs}
                    onChange={(e) => setIngCarbs(e.target.value)}
                    className="h-9 rounded-xl border border-border bg-background px-3 text-xs"
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Fat (g)"
                    value={ingFat}
                    onChange={(e) => setIngFat(e.target.value)}
                    className="h-9 rounded-xl border border-border bg-background px-3 text-xs"
                  />
                </div>
                <Button type="submit" variant="primary" size="sm" className="w-full">
                  Add Ingredient
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="overflow-hidden lg:col-span-8">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/60 text-xs font-semibold text-muted-foreground uppercase">
                  <tr>
                    <th className="px-4 py-3">Ingredient</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">kcal/100g</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Toggle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.ingredients.map((ing) => (
                    <tr key={ing.id}>
                      <td className="px-4 py-2.5 font-medium text-foreground">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: ing.colorHex }}
                          />
                          {ing.name}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs capitalize text-muted-foreground">
                        {ing.category}
                      </td>
                      <td className="px-4 py-2.5 text-xs tabular-nums">
                        {ing.calories ?? "NULL"}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={ing.active ? "secondary" : "muted"}>
                          {ing.active ? "Active" : "Hidden"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void toggleIngredient(ing)}
                        >
                          {ing.active ? "Disable" : "Enable"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "recipes" ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.recipes.map((r) => (
            <Card key={r.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="capitalize">
                    {r.category}
                  </Badge>
                  <Badge variant={r.isPublic ? "secondary" : "muted"}>
                    {r.isPublic ? "Public" : "Private"}
                  </Badge>
                </div>
                <CardTitle className="mt-1 text-lg">{r.title}</CardTitle>
                <CardDescription className="text-xs">
                  Owner: {r.ownerName ?? "System"} · {r.ingredients.length} ingredients ·{" "}
                  {r.nutrition.perServing.calories ?? "—"} kcal/serv.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-end">
                <Button variant="outline" size="sm" onClick={() => void deleteRecipe(r.id)}>
                  Delete
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
