"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { NutritionStatCard } from "@/components/nutrition/nutrition-stat-card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { HERO_MEDIA } from "@/data/placeholders";
import { formatCurrency, ORDER_STATUS_LABELS } from "@/lib/orders/state-machine";
import type { OrderDTO, RecipeDTO } from "@/types/domain";
import type { NutritionMetric } from "@/types/recipe";

const QUICK_ACTIONS = [
  {
    title: "Shop Virtual Supermarket",
    description: "Explore 72 Indian & global ingredients and stock your pantry.",
    href: "/supermarket",
    cta: "Browse Supermarket",
    variant: "primary" as const,
  },
  {
    title: "Open 3D Virtual Kitchen",
    description: "Prep, cut, mix, cook, and plate recipes interactively.",
    href: "/kitchen",
    cta: "Enter Studio",
    variant: "outline" as const,
  },
  {
    title: "Create or Edit Recipes",
    description: "Draft balanced dishes with deterministic nutrition calculation.",
    href: "/recipes",
    cta: "Open Library",
    variant: "outline" as const,
  },
] as const;

export function LiveDashboard() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<RecipeDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [ingredientCount, setIngredientCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const reqs: Array<Promise<unknown>> = [
      fetch("/api/recipes", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/ingredients", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ];
    if (user) {
      reqs.push(fetch("/api/orders", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)));
    }

    Promise.all(reqs)
      .then((results) => {
        if (!active) return;
        const recJson = results[0] as { ok?: boolean; data?: { recipes: RecipeDTO[] } } | null;
        const ingJson = results[1] as { ok?: boolean; data?: { ingredients: unknown[] } } | null;
        const ordJson = results[2] as { ok?: boolean; data?: { orders: OrderDTO[] } } | null | undefined;
        if (recJson?.ok && recJson.data?.recipes) setRecipes(recJson.data.recipes);
        if (ingJson?.ok && ingJson.data?.ingredients) setIngredientCount(ingJson.data.ingredients.length);
        if (ordJson?.ok && ordJson.data?.orders) setOrders(ordJson.data.orders);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const featuredDish = recipes[0] ?? null;

  const avgStats = useMemo(() => {
    if (recipes.length === 0) {
      return { avgCalories: null, avgProtein: null, avgCarbs: null, avgFat: null };
    }
    const cals = recipes.map((r) => r.nutrition.perServing.calories).filter((v): v is number => v != null);
    const prot = recipes.map((r) => r.nutrition.perServing.proteinGrams).filter((v): v is number => v != null);
    const carb = recipes.map((r) => r.nutrition.perServing.carbsGrams).filter((v): v is number => v != null);
    const fat = recipes.map((r) => r.nutrition.perServing.fatGrams).filter((v): v is number => v != null);
    const avg = (arr: number[]) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null);
    return {
      avgCalories: avg(cals),
      avgProtein: avg(prot),
      avgCarbs: avg(carb),
      avgFat: avg(fat),
    };
  }, [recipes]);

  const liveMetrics: NutritionMetric[] = [
    {
      id: "recipes",
      label: "Live Recipes",
      value: loading ? "…" : `${recipes.length}`,
      target: `${ingredientCount} DB ingredients`,
      detail: "Backed by PostgreSQL & deterministic nutrition profiles.",
      percent: Math.min(100, recipes.length * 15),
      accent: "primary",
    },
    {
      id: "orders",
      label: user ? "Your Orders" : "Active Kitchen",
      value: loading ? "…" : user ? `${orders.length}` : "Demo",
      target: user ? `${orders.filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED").length} in progress` : "Sign in to track",
      detail: user ? "Immutable snapshots with audit event timeline." : "Register or sign in to place prototype orders.",
      percent: user ? Math.min(100, orders.length * 25) : 0,
      accent: "secondary",
    },
    {
      id: "avg-calories",
      label: "Avg Recipe Energy",
      value: avgStats.avgCalories != null ? `${avgStats.avgCalories} kcal` : "—",
      target: "Per serving average",
      detail: "Computed across currently visible database recipes.",
      percent: avgStats.avgCalories != null ? Math.min(100, Math.round((avgStats.avgCalories / 700) * 100)) : 0,
      accent: "warm",
    },
    {
      id: "avg-protein",
      label: "Avg Recipe Protein",
      value: avgStats.avgProtein != null ? `${avgStats.avgProtein} g` : "—",
      target: "Per serving average",
      detail: "Calculated deterministically from ingredient profiles.",
      percent: avgStats.avgProtein != null ? Math.min(100, Math.round((avgStats.avgProtein / 40) * 100)) : 0,
      accent: "fiber",
    },
  ];

  const recentOrders = orders.slice(0, 4);

  return (
    <div className="space-y-10">
      {/* Warm Personalized Welcome Banner */}
      <section className="nc-animate-in grid overflow-hidden rounded-[2rem] border border-border bg-surface shadow-[var(--shadow-card)] lg:grid-cols-12">
        <div className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:col-span-7 lg:p-10">
          <div className="space-y-2.5">
            <Badge variant="primary">
              {user ? `Live Dashboard · ${user.name.split(" ")[0]}` : "Culinary Dashboard · Live DB"}
            </Badge>
            <h1 className="font-display text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              {user
                ? `Welcome back, ${user.name.split(" ")[0]}.`
                : "Good evening, let's cook something balanced."}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Real-time overview powered by PostgreSQL recipes, deterministic nutrition
              averages, supermarket inventory, and live order tracking.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/kitchen" className={buttonStyles({ variant: "primary", size: "md" })}>
              Open Virtual Kitchen
            </Link>
            <Link href="/supermarket" className={buttonStyles({ variant: "outline", size: "md" })}>
              Browse Supermarket
            </Link>
          </div>
        </div>

        <div className="relative min-h-[240px] overflow-hidden bg-surface-muted lg:col-span-5">
          <Image
            src={featuredDish?.imagePath || "/images/recipe-quinoa-bowl.jpg"}
            alt={featuredDish?.title || "Featured NutriCraft dish"}
            fill
            sizes="(max-width: 1024px) 100vw, 42vw"
            preload
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent"
          />
          <div className="absolute right-5 bottom-5 left-5 text-white">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-white/80 uppercase">
              Latest Saved Dish
            </p>
            <p className="mt-0.5 font-display text-xl font-medium">
              {featuredDish?.title ?? "Loading recipes..."}
            </p>
            {featuredDish ? (
              <p className="mt-1 text-xs text-white/85 tabular-nums">
                {featuredDish.prepMinutes + (featuredDish.cookMinutes ?? 0)} min ·{" "}
                {featuredDish.nutrition.perServing.calories ?? "—"} kcal ·{" "}
                {featuredDish.nutrition.perServing.proteinGrams ?? "—"}g protein
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Live PostgreSQL Snapshot Cards */}
      <section aria-labelledby="nutrition-summary-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="nutrition-summary-heading"
              className="font-display text-2xl font-medium tracking-tight text-foreground"
            >
              Live Kitchen &amp; Nutrition Snapshot
            </h2>
            <p className="text-xs text-muted-foreground">
              Derived directly from PostgreSQL records — zero fabricated user logs.
            </p>
          </div>
          <Link href="/nutrition" className="text-sm font-medium text-primary hover:underline">
            Open Nutrition Studio &rarr;
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {liveMetrics.map((metric) => (
            <NutritionStatCard key={metric.id} metric={metric} />
          ))}
        </div>
      </section>

      {/* Main Split: Recent Live Recipes + Orders / Sidebar */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <section aria-labelledby="recent-recipes-heading" className="space-y-6 lg:col-span-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="recent-recipes-heading"
                className="font-display text-2xl font-medium tracking-tight text-foreground"
              >
                Recent Database Recipes
              </h2>
              <Link href="/recipes" className="text-sm font-medium text-primary hover:underline">
                View all &rarr;
              </Link>
            </div>

            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {[1, 2].map((n) => (
                  <div key={n} className="h-64 animate-pulse rounded-3xl border border-border bg-surface" />
                ))}
              </div>
            ) : recipes.length === 0 ? (
              <Card className="border-dashed text-center">
                <CardContent className="py-10">
                  <p className="text-sm text-muted-foreground">No recipes in PostgreSQL yet.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {recipes.slice(0, 4).map((recipe) => (
                  <Link
                    key={recipe.id}
                    href="/recipes"
                    className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-soft)] transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--shadow-card)]"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
                      <Image
                        src={recipe.imagePath || "/images/recipe-quinoa-bowl.jpg"}
                        alt={recipe.title}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute top-3 left-3">
                        <Badge variant="glass" className="capitalize">
                          {recipe.category}
                        </Badge>
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="capitalize">{recipe.difficulty}</span>
                        <span className="font-semibold text-secondary tabular-nums">
                          {formatCurrency(recipe.priceCents)}
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-lg font-medium text-foreground group-hover:text-primary">
                        {recipe.title}
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        {recipe.nutrition.perServing.calories ?? "—"} kcal ·{" "}
                        {recipe.nutrition.perServing.proteinGrams ?? "—"}g protein ·{" "}
                        {recipe.ingredients.length} ingredients
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent Live Orders (signed-in users) */}
          {user ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-medium text-foreground">
                  Recent Orders
                </h2>
                <Link href="/orders" className="text-sm font-medium text-primary hover:underline">
                  Track Orders &rarr;
                </Link>
              </div>
              {recentOrders.length === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="py-8 text-center text-sm text-muted-foreground">
                    No orders yet. Create a meal in the Virtual Kitchen and place your first prototype order.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-2.5">
                  {recentOrders.map((order) => {
                    const label = ORDER_STATUS_LABELS[order.status] ?? order.status;
                    const variant =
                      order.status === "COMPLETED" || order.status === "DELIVERED"
                        ? "secondary"
                        : order.status === "CANCELLED"
                        ? "outline"
                        : order.status === "COOKING" || order.status === "OUT_FOR_DELIVERY"
                        ? "primary"
                        : "warm";
                    return (
                      <div
                        key={order.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-soft)]"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                              {order.orderNumber}
                            </span>
                            <Badge variant={variant} className="text-[10px]">
                              {label}
                            </Badge>
                          </div>
                          <p className="mt-1 font-medium text-foreground">
                            {order.recipeSnapshot.title}
                          </p>
                        </div>
                        <span className="font-semibold text-secondary tabular-nums">
                          {formatCurrency(order.totalCents)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}
        </section>

        <aside className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xl">Quick Actions</CardTitle>
              <CardDescription>
                Jump straight into shopping, 3D cooking, or recipe management.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-1">
              {QUICK_ACTIONS.map((action) => (
                <div
                  key={action.href}
                  className="rounded-2xl border border-border bg-surface-muted/45 p-4 transition-colors hover:border-border-strong"
                >
                  <h3 className="text-sm font-semibold text-foreground">{action.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {action.description}
                  </p>
                  <Link
                    href={action.href}
                    className={buttonStyles({
                      variant: action.variant,
                      size: "sm",
                      className: "mt-3",
                    })}
                  >
                    {action.cta}
                  </Link>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
              <Image
                src={HERO_MEDIA.virtualKitchen}
                alt={HERO_MEDIA.virtualKitchenAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover"
              />
              <div className="absolute top-3 left-3">
                <Badge variant="glass">Interactive 3D</Badge>
              </div>
            </div>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">5-Station Virtual Kitchen</CardTitle>
              <CardDescription>
                Drag ingredients, slice with knives, sear on induction burners, and
                plate with garnishes.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <Link
                href="/kitchen"
                className={buttonStyles({ variant: "secondary", size: "sm", className: "w-full" })}
              >
                Enter Virtual Kitchen
              </Link>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
