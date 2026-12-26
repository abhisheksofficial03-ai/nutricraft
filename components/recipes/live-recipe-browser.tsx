"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { EditRecipeModal } from "@/components/recipes/edit-recipe-modal";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { formatCurrency } from "@/lib/orders/state-machine";
import type { PaymentMethod, RecipeDTO } from "@/types/domain";

const CATEGORIES = ["all", "breakfast", "lunch", "dinner", "snack", "dessert", "beverage"] as const;

export function LiveRecipeBrowser() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [recipes, setRecipes] = useState<RecipeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [mineOnly, setMineOnly] = useState(false);

  const [selectedRecipe, setSelectedRecipe] = useState<RecipeDTO | null>(null);
  const [editingRecipe, setEditingRecipe] = useState<RecipeDTO | null>(null);
  const [orderServings, setOrderServings] = useState(2);
  const [deliveryAddress, setDeliveryAddress] = useState("742 Evergreen Terrace, Apt 4B");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("ONLINE_PAYMENT");
  const [placingOrder, setPlacingOrder] = useState(false);

  const loadRecipes = useCallback(async (onlyMine: boolean) => {
    setLoading(true);
    try {
      const qs = onlyMine ? "?mine=true" : "";
      const res = await fetch(`/api/recipes${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok: boolean;
        data?: { recipes: RecipeDTO[] };
      };
      if (json.ok) setRecipes(json.data?.recipes ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const qs = mineOnly ? "?mine=true" : "";
    fetch(`/api/recipes${qs}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; data?: { recipes: RecipeDTO[] } } | null) => {
        if (active && json?.ok) setRecipes(json.data?.recipes ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mineOnly]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      const catOk = category === "all" || r.category === category;
      const qOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        (r.description?.toLowerCase().includes(q) ?? false) ||
        r.ingredients.some((i) => i.ingredientName.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [recipes, search, category]);

  const handleDelete = async (recipe: RecipeDTO) => {
    const res = await fetch(`/api/recipes/${recipe.id}`, { method: "DELETE" });
    const json = (await res.json()) as { ok: boolean; error?: { message: string } };
    if (!res.ok || !json.ok) {
      showToast({
        title: "Cannot delete",
        description: json.error?.message ?? "Permission denied.",
      });
      return;
    }
    setSelectedRecipe(null);
    showToast({ title: "Recipe deleted", description: recipe.title, tone: "success" });
    void loadRecipes(mineOnly);
  };

  const handleOrder = async () => {
    if (!selectedRecipe) return;
    if (!user) {
      showToast({
        title: "Sign in required",
        description: "Please sign in as a customer to place an order.",
      });
      router.push("/login");
      return;
    }
    setPlacingOrder(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipeId: selectedRecipe.id,
          servings: orderServings,
          deliveryAddress: deliveryAddress.trim() || user.address || "742 Evergreen Terrace",
          paymentMethod,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { order: { orderNumber: string } };
        error?: { message: string };
      };
      if (!res.ok || !json.ok || !json.data?.order) {
        showToast({
          title: "Order failed",
          description: json.error?.message ?? "Could not place order.",
        });
        return;
      }
      setSelectedRecipe(null);
      showToast({
        title: `Order ${json.data.order.orderNumber} placed!`,
        description: "Track kitchen & delivery progress on the Orders page.",
        tone: "success",
      });
      router.push("/orders");
    } finally {
      setPlacingOrder(false);
    }
  };

  const canDeleteSelected =
    selectedRecipe &&
    user &&
    (user.role === "ADMIN" || selectedRecipe.ownerId === user.id);

  return (
    <div className="space-y-7">
      <div className="rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-soft)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipes or ingredients..."
            className="h-11 w-full rounded-full border border-border bg-background px-4 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 lg:max-w-md"
          />

          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer",
                  category === cat
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground"
                )}
              >
                {cat}
              </button>
            ))}

            {user ? (
              <Button
                variant={mineOnly ? "secondary" : "outline"}
                size="sm"
                onClick={() => {
                  setLoading(true);
                  setMineOnly((prev) => !prev);
                }}
              >
                {mineOnly ? "My Recipes ✓" : "My Recipes"}
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-3xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed text-center">
          <CardContent className="py-14">
            <h2 className="font-display text-2xl font-medium text-foreground">
              No recipes found
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Create your own balanced meal in the 3D Virtual Kitchen or Recipe Builder.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link href="/kitchen" className={buttonStyles({ variant: "primary" })}>
                Open Virtual Kitchen
              </Link>
              <Link href="/recipes/create" className={buttonStyles({ variant: "outline" })}>
                Recipe Builder
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((recipe) => (
            <article
              key={recipe.id}
              onClick={() => {
                setSelectedRecipe(recipe);
                setOrderServings(recipe.servings);
                setDeliveryAddress(user?.address || "742 Evergreen Terrace, Apt 4B");
              }}
              className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:border-border-strong hover:shadow-[var(--shadow-card)]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
                <Image
                  src={recipe.imagePath || "/images/recipe-quinoa-bowl.jpg"}
                  alt={recipe.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute top-3 right-3 left-3 flex justify-between">
                  <Badge variant="glass" className="capitalize">
                    {recipe.category}
                  </Badge>
                  <Badge variant="glass">{recipe.prepMinutes + (recipe.cookMinutes ?? 0)} min</Badge>
                </div>
                <div className="absolute bottom-3 left-3.5 text-xs font-medium text-white tabular-nums">
                  {recipe.nutrition.perServing.calories ?? "—"} kcal ·{" "}
                  {recipe.nutrition.perServing.proteinGrams ?? "—"}g protein
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="capitalize">{recipe.difficulty}</span>
                  <span className="font-semibold text-secondary tabular-nums">
                    {formatCurrency(recipe.priceCents)}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-xl font-medium text-foreground group-hover:text-primary">
                  {recipe.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                  {recipe.description || "Custom recipe saved to PostgreSQL."}
                </p>

                <div className="mt-auto pt-4">
                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-surface-muted/80 px-3 py-2 text-center text-xs tabular-nums">
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Protein</p>
                      <p className="font-semibold text-secondary">
                        {recipe.nutrition.perServing.proteinGrams ?? "—"}g
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Carbs</p>
                      <p className="font-semibold text-accent-warm">
                        {recipe.nutrition.perServing.carbsGrams ?? "—"}g
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Fat</p>
                      <p className="font-semibold text-primary">
                        {recipe.nutrition.perServing.fatGrams ?? "—"}g
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Recipe Detail & Order Modal */}
      {selectedRecipe ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedRecipe(null)}
        >
          <div
            className="nc-modal-in max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-surface shadow-[var(--shadow-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] w-full bg-surface-muted">
              <Image
                src={selectedRecipe.imagePath || "/images/recipe-quinoa-bowl.jpg"}
                alt={selectedRecipe.title}
                fill
                sizes="(max-width: 768px) 100vw, 672px"
                className="object-cover"
              />
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedRecipe(null)}
                className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-5 p-6">
              <CardHeader className="p-0">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="primary" className="capitalize">
                    {selectedRecipe.category}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {selectedRecipe.difficulty}
                  </Badge>
                  <Badge variant="secondary">
                    {selectedRecipe.servings} {selectedRecipe.servings === 1 ? "serving" : "servings"}
                  </Badge>
                </div>
                <CardTitle className="mt-2 text-2xl">{selectedRecipe.title}</CardTitle>
                <CardDescription>
                  {selectedRecipe.description || "Persisted NutriCraft recipe."}
                </CardDescription>
              </CardHeader>

              <div className="grid grid-cols-4 gap-2 text-center text-xs tabular-nums">
                <div className="rounded-2xl bg-surface-muted p-3">
                  <p className="text-muted-foreground">Calories</p>
                  <p className="mt-0.5 font-display text-lg font-medium text-foreground">
                    {selectedRecipe.nutrition.perServing.calories ?? "—"}
                  </p>
                </div>
                <div className="rounded-2xl bg-secondary-soft p-3">
                  <p className="text-secondary">Protein</p>
                  <p className="mt-0.5 font-display text-lg font-medium text-secondary">
                    {selectedRecipe.nutrition.perServing.proteinGrams ?? "—"}g
                  </p>
                </div>
                <div className="rounded-2xl bg-accent-warm-soft p-3">
                  <p className="text-accent-warm">Carbs</p>
                  <p className="mt-0.5 font-display text-lg font-medium text-foreground">
                    {selectedRecipe.nutrition.perServing.carbsGrams ?? "—"}g
                  </p>
                </div>
                <div className="rounded-2xl bg-primary-soft p-3">
                  <p className="text-primary">Fat</p>
                  <p className="mt-0.5 font-display text-lg font-medium text-primary">
                    {selectedRecipe.nutrition.perServing.fatGrams ?? "—"}g
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-surface-muted/60 p-4">
                <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Ingredients ({selectedRecipe.ingredients.length})
                </p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {selectedRecipe.ingredients.map((ri) => (
                    <li key={ri.id} className="flex justify-between gap-2">
                      <span>{ri.ingredientName}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {ri.quantity} {ri.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-3 rounded-2xl border border-border p-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-medium text-foreground">Servings</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={orderServings}
                    onChange={(e) => setOrderServings(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground">Payment</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-2.5 text-xs"
                  >
                    <option value="ONLINE_PAYMENT">Online (Simulated)</option>
                    <option value="CASH_ON_DELIVERY">Cash on Delivery</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground">Address</label>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {canDeleteSelected ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingRecipe(selectedRecipe);
                        setSelectedRecipe(null);
                      }}
                    >
                      Edit Recipe
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleDelete(selectedRecipe)}
                      className="text-primary hover:bg-primary-soft"
                    >
                      Delete
                    </Button>
                  </div>
                ) : (
                  <span />
                )}

                <div className="flex gap-2">
                  <Button variant="outline" size="md" onClick={() => setSelectedRecipe(null)}>
                    Close
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    disabled={placingOrder}
                    onClick={() => void handleOrder()}
                  >
                    {placingOrder ? "Placing Order..." : "Place Prototype Order"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {editingRecipe ? (
        <EditRecipeModal
          recipe={editingRecipe}
          onClose={() => setEditingRecipe(null)}
          onSaved={(updated) => {
            setEditingRecipe(null);
            setSelectedRecipe(updated);
            setRecipes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
          }}
        />
      ) : null}
    </div>
  );
}
