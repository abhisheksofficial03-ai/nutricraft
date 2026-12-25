"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import type { SelectedKitchenIngredient } from "@/components/kitchen/kitchen-scene";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { calculateRecipeNutrition } from "@/lib/nutrition/calculator";
import { formatCurrency } from "@/lib/orders/state-machine";
import { getServerThemeSnapshot, getThemeSnapshot, subscribeTheme } from "@/lib/theme";
import type { IngredientDTO, MeasurementUnit, PaymentMethod, RecipeDTO } from "@/types/domain";

const KitchenScene = dynamic(
  () => import("@/components/kitchen/kitchen-scene").then((m) => m.KitchenScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-[1.75rem] bg-surface-muted p-6 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-foreground">
          Preparing your 3D Virtual Kitchen...
        </p>
      </div>
    ),
  }
);

const CATEGORIES = ["all", "grain", "protein", "produce", "dairy", "fruit", "fat", "spice"] as const;
const UNITS: readonly MeasurementUnit[] = ["g", "kg", "ml", "l", "cup", "tbsp", "tsp", "piece", "oz"];

export function VirtualKitchenStudio() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const [catalog, setCatalog] = useState<IngredientDTO[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const [items, setItems] = useState<SelectedKitchenIngredient[]>([]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const uidCounter = useRef(1);

  // Recipe metadata
  const [recipeTitle, setRecipeTitle] = useState("My NutriCraft Bowl");
  const [servings, setServings] = useState(2);
  const [category, setCategory] = useState<"breakfast" | "lunch" | "dinner" | "snack">("lunch");
  const [saving, setSaving] = useState(false);

  // Order modal state
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [lastSavedRecipe, setLastSavedRecipe] = useState<RecipeDTO | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState("742 Evergreen Terrace, Apt 4B");
  const [addressEdited, setAddressEdited] = useState(false);
  const effectiveDeliveryAddress = addressEdited ? deliveryAddress : (user?.address || deliveryAddress);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("ONLINE_PAYMENT");
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadIngredients() {
      try {
        const res = await fetch("/api/ingredients", { cache: "no-store" });
        const json = (await res.json()) as {
          ok: boolean;
          data?: { ingredients: IngredientDTO[] };
        };
        if (!cancelled && json.ok && json.data?.ingredients) {
          setCatalog(json.data.ingredients);
          // Pre-place 3 colorful starter items so the 3D kitchen feels alive immediately
          const starters = ["Quinoa, Cooked", "Salmon Fillet", "Cherry Tomatoes"];
          const preloaded: SelectedKitchenIngredient[] = [];
          for (const name of starters) {
            const match = json.data.ingredients.find((i) => i.name === name);
            if (match) {
              preloaded.push({
                uid: `kit-${uidCounter.current++}`,
                ingredient: match,
                quantity: name === "Salmon Fillet" ? 150 : 120,
                unit: match.defaultUnit,
              });
            }
          }
          if (preloaded.length > 0) {
            setItems(preloaded);
            setSelectedUid(preloaded[0]!.uid);
          }
        }
      } catch {
        showToast({
          title: "Could not load ingredients",
          description: "Check that PostgreSQL is running and seeded.",
        });
      } finally {
        if (!cancelled) setLoadingCatalog(false);
      }
    }
    void loadIngredients();
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((ing) => {
      const catOk = activeCategory === "all" || ing.category === activeCategory;
      const qOk = !q || ing.name.toLowerCase().includes(q) || ing.category.includes(q);
      return catOk && qOk;
    });
  }, [catalog, search, activeCategory]);

  const nutrition = useMemo(
    () =>
      calculateRecipeNutrition(
        items.map((item) => ({
          ingredient: item.ingredient,
          quantity: item.quantity,
          unit: item.unit,
        })),
        servings
      ),
    [items, servings]
  );

  const estimatedTotalCents = Math.max(699, nutrition.estimatedPriceCents + 350);

  const addIngredient = (ingredient: IngredientDTO) => {
    const defaultQty =
      ingredient.defaultUnit === "piece"
        ? 1
        : ingredient.defaultUnit === "tbsp" || ingredient.defaultUnit === "tsp"
        ? 1
        : 100;

    const uid = `kit-${uidCounter.current++}`;
    setItems((prev) => [
      ...prev,
      { uid, ingredient, quantity: defaultQty, unit: ingredient.defaultUnit },
    ]);
    setSelectedUid(uid);
    showToast({
      title: `Placed ${ingredient.name}`,
      description: "Added to the 3D countertop and nutrition total.",
      tone: "success",
    });
  };

  const updateItem = (uid: string, patch: Partial<Pick<SelectedKitchenIngredient, "quantity" | "unit">>) => {
    setItems((prev) => prev.map((row) => (row.uid === uid ? { ...row, ...patch } : row)));
  };

  const removeItem = (uid: string) => {
    setItems((prev) => prev.filter((row) => row.uid !== uid));
    if (selectedUid === uid) setSelectedUid(null);
  };

  const saveRecipeToDb = async (): Promise<RecipeDTO | null> => {
    if (!user) {
      showToast({
        title: "Sign in required",
        description: "Please sign in to save your Virtual Kitchen recipe to PostgreSQL.",
      });
      router.push("/login");
      return null;
    }

    if (items.length === 0) {
      showToast({
        title: "Add ingredients first",
        description: "Place at least one ingredient into your Virtual Kitchen.",
      });
      return null;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: recipeTitle.trim() || "Custom Virtual Kitchen Recipe",
          description: `Built interactively in NutriCraft 3D Virtual Kitchen with ${items.length} ingredients.`,
          servings,
          prepMinutes: Math.max(10, items.length * 4),
          cookMinutes: 15,
          difficulty: items.length > 5 ? "moderate" : "easy",
          category,
          isPublic: false,
          ingredients: items.map((item, idx) => ({
            ingredientId: item.ingredient.id,
            quantity: String(item.quantity),
            unit: item.unit,
            displayOrder: idx,
          })),
          steps: [
            {
              stepNumber: 1,
              instructions: "Prepare and portion all selected Virtual Kitchen ingredients on the chopping board.",
              durationMinutes: 5,
            },
            {
              stepNumber: 2,
              instructions: "Combine ingredients in the prep bowl or cook gently in the skillet as needed.",
              durationMinutes: 10,
            },
          ],
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { recipe: RecipeDTO };
        error?: { message: string };
      };
      if (!res.ok || !json.ok || !json.data?.recipe) {
        showToast({
          title: "Save failed",
          description: json.error?.message ?? "Could not save recipe.",
        });
        return null;
      }

      setLastSavedRecipe(json.data.recipe);
      showToast({
        title: "Saved to PostgreSQL!",
        description: `"${json.data.recipe.title}" is now persisted in your recipe library.`,
        tone: "success",
      });
      return json.data.recipe;
    } catch {
      showToast({ title: "Network error", description: "Could not reach /api/recipes." });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndOpenOrder = async () => {
    const saved = await saveRecipeToDb();
    if (saved) {
      setOrderModalOpen(true);
    }
  };

  const handlePlaceOrder = async () => {
    if (!lastSavedRecipe) return;
    setPlacingOrder(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipeId: lastSavedRecipe.id,
          servings,
          deliveryAddress: effectiveDeliveryAddress,
          paymentMethod,
          customerNotes: "Created via 3D Virtual Kitchen studio.",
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

      setOrderModalOpen(false);
      showToast({
        title: `Order ${json.data.order.orderNumber} placed!`,
        description: "Redirecting to live order tracking and simulated payment.",
        tone: "success",
      });
      router.push("/orders");
    } catch {
      showToast({ title: "Network error", description: "Could not place order." });
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact Studio Header */}
      <div className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-soft)] lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">Interactive 3D Studio</Badge>
            <Badge variant="secondary">PostgreSQL Ingredients</Badge>
          </div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            Virtual Kitchen
          </h1>
          <p className="text-sm text-muted-foreground">
            Drag to orbit · Click ingredients on the left to place them on the 3D
            countertop, tweak quantities, and see live nutrition update instantly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0 lg:flex-nowrap">
          <input
            aria-label="Recipe name"
            type="text"
            value={recipeTitle}
            onChange={(e) => setRecipeTitle(e.target.value)}
            placeholder="Recipe title..."
            className="h-10 w-44 rounded-full border border-border bg-background px-4 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 xl:w-52"
          />
          <Button variant="outline" size="md" disabled={saving} onClick={() => void saveRecipeToDb()}>
            {saving ? "Saving..." : "Save Recipe"}
          </Button>
          <Button variant="primary" size="md" disabled={saving} onClick={() => void handleSaveAndOpenOrder()}>
            Save &amp; Order
          </Button>
        </div>
      </div>

      {/* Main 3-column Interactive Workbench */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* LEFT: Ingredient Pantry Catalog */}
        <Card className="flex max-h-[680px] flex-col overflow-hidden xl:col-span-3">
          <CardHeader className="space-y-3 border-b border-border/70 p-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Pantry Catalog</CardTitle>
              <span className="text-xs text-muted-foreground">{catalog.length} items</span>
            </div>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ingredients..."
              className="h-9 w-full rounded-full border border-border bg-background px-3.5 text-xs text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
            />
            <div className="flex gap-1 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer",
                    activeCategory === cat
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="flex-1 space-y-2 overflow-y-auto p-3">
            {loadingCatalog ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Loading PostgreSQL pantry...
              </p>
            ) : filteredCatalog.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No ingredients match that filter.
              </p>
            ) : (
              filteredCatalog.map((ing) => (
                <button
                  key={ing.id}
                  type="button"
                  onClick={() => addIngredient(ing)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface-muted/40 p-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary-soft/35 cursor-pointer"
                >
                  <span
                    aria-hidden="true"
                    className="h-8 w-8 shrink-0 rounded-xl border border-black/10 shadow-xs"
                    style={{ backgroundColor: ing.colorHex }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {ing.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground capitalize tabular-nums">
                      {ing.category} · {ing.calories ?? "—"} kcal/100g
                    </p>
                  </div>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-primary">
                    +
                  </span>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* CENTER: Live 3D Three.js Kitchen Scene */}
        <div className="flex flex-col gap-3 xl:col-span-6">
          <div className="relative h-[420px] w-full rounded-[1.75rem] border border-border shadow-[var(--shadow-elevated)] sm:h-[540px] xl:h-[580px]">
            <KitchenScene
              items={items}
              selectedUid={selectedUid}
              onSelect={setSelectedUid}
              isDark={theme === "dark"}
            />

            <div className="pointer-events-none absolute top-4 left-4 flex flex-wrap gap-2">
              <Badge variant="glass">
                {items.length} {items.length === 1 ? "item" : "items"} on counter
              </Badge>
              {selectedUid ? (
                (() => {
                  const sel = items.find((i) => i.uid === selectedUid);
                  return sel ? (
                    <Badge variant="glass">
                      Selected: {sel.ingredient.name} ({sel.quantity}
                      {sel.unit})
                    </Badge>
                  ) : null;
                })()
              ) : (
                <Badge variant="glass">Drag to orbit · Scroll to zoom</Badge>
              )}
            </div>

            <div className="pointer-events-none absolute right-4 bottom-4 left-4 flex items-center justify-between gap-2 text-[11px] text-white/90">
              <span className="rounded-full bg-black/50 px-3 py-1 backdrop-blur-xs">
                Stations: Chopping Board · Prep Bowl · Skillet
              </span>
              {items.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setItems([]);
                    setSelectedUid(null);
                  }}
                  className="pointer-events-auto rounded-full bg-black/60 px-3 py-1 font-medium text-white backdrop-blur-xs hover:bg-black/80 cursor-pointer"
                >
                  Clear Counter
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5">
                <span className="font-medium text-foreground">Category:</span>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as "breakfast" | "lunch" | "dinner" | "snack")
                  }
                  className="rounded-lg border border-border bg-background px-2 py-1 text-xs text-foreground"
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                  <option value="snack">Snack</option>
                </select>
              </label>

              <label className="flex items-center gap-1.5">
                <span className="font-medium text-foreground">Servings:</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={servings}
                  onChange={(e) => setServings(Math.max(1, Number(e.target.value) || 1))}
                  className="w-14 rounded-lg border border-border bg-background px-2 py-1 text-xs text-foreground tabular-nums"
                />
              </label>
            </div>

            <span>
              Demo prices &amp; USDA-inspired reference nutrition data.
            </span>
          </div>
        </div>

        {/* RIGHT: Active Basket + Live Deterministic Nutrition Engine */}
        <Card className="flex max-h-[680px] flex-col overflow-hidden xl:col-span-3">
          <CardHeader className="border-b border-border/70 p-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Live Nutrition</CardTitle>
              <Badge variant={nutrition.isComplete ? "secondary" : "warm"}>
                {nutrition.isComplete ? "Complete" : "Partial"}
              </Badge>
            </div>

            <div className="mt-3 rounded-2xl bg-primary-soft/75 p-3.5 text-center">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-primary uppercase">
                Per Serving ({servings})
              </p>
              <p className="mt-0.5 font-display text-3xl font-medium text-foreground tabular-nums">
                {nutrition.perServing.calories ?? "—"}{" "}
                <span className="text-base font-normal text-muted-foreground">kcal</span>
              </p>
              <p className="mt-1 text-xs font-semibold text-secondary tabular-nums">
                Est. Order Total: {formatCurrency(estimatedTotalCents)}
              </p>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-secondary-soft p-2">
                <p className="text-[10px] font-semibold text-secondary uppercase">Protein</p>
                <p className="text-sm font-bold text-foreground tabular-nums">
                  {nutrition.perServing.proteinGrams ?? "—"}g
                </p>
              </div>
              <div className="rounded-xl bg-accent-warm-soft p-2">
                <p className="text-[10px] font-semibold text-accent-warm uppercase">Carbs</p>
                <p className="text-sm font-bold text-foreground tabular-nums">
                  {nutrition.perServing.carbsGrams ?? "—"}g
                </p>
              </div>
              <div className="rounded-xl bg-primary-soft p-2">
                <p className="text-[10px] font-semibold text-primary uppercase">Fat</p>
                <p className="text-sm font-bold text-foreground tabular-nums">
                  {nutrition.perServing.fatGrams ?? "—"}g
                </p>
              </div>
            </div>

            <div className="mt-2 flex justify-between text-[11px] text-muted-foreground tabular-nums">
              <span>Fiber: {nutrition.perServing.fiberGrams ?? "—"}g</span>
              <span>Sugar: {nutrition.perServing.sugarGrams ?? "—"}g</span>
              <span>Sodium: {nutrition.perServing.sodiumMilligrams ?? "—"}mg</span>
            </div>
          </CardHeader>

          <CardContent className="flex-1 space-y-2.5 overflow-y-auto p-3">
            <p className="px-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              On Counter ({items.length})
            </p>
            {items.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                Click any ingredient from the Pantry Catalog to place it in the 3D kitchen.
              </p>
            ) : (
              items.map((item) => {
                const selected = item.uid === selectedUid;
                return (
                  <div
                    key={item.uid}
                    onClick={() => setSelectedUid(item.uid)}
                    className={cn(
                      "rounded-2xl border p-2.5 transition-colors cursor-pointer",
                      selected
                        ? "border-primary bg-primary-soft/35"
                        : "border-border bg-surface-muted/40 hover:border-border-strong"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: item.ingredient.colorHex }}
                        />
                        <span className="truncate text-xs font-semibold text-foreground">
                          {item.ingredient.name}
                        </span>
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${item.ingredient.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeItem(item.uid);
                        }}
                        className="text-xs text-muted-foreground hover:text-primary cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="number"
                        step="any"
                        min="0.1"
                        value={item.quantity}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateItem(item.uid, {
                            quantity: Math.max(0.1, Number(e.target.value) || 0.1),
                          })
                        }
                        className="h-8 w-20 rounded-lg border border-border bg-surface px-2 text-xs text-foreground tabular-nums"
                      />
                      <select
                        value={item.unit}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateItem(item.uid, { unit: e.target.value as MeasurementUnit })
                        }
                        className="h-8 flex-1 rounded-lg border border-border bg-surface px-2 text-xs text-foreground"
                      >
                        {UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })
            )}

            {nutrition.missingIngredients.length > 0 ? (
              <div className="rounded-xl border border-accent-warm/30 bg-accent-warm-soft p-2.5 text-[11px] text-foreground">
                <p className="font-semibold">Conversion note</p>
                <p className="mt-0.5 text-muted-foreground">
                  {nutrition.missingIngredients[0]?.name}:{" "}
                  {nutrition.missingIngredients[0]?.reason}
                </p>
              </div>
            ) : null}

            {!user ? (
              <Link
                href="/login"
                className={buttonStyles({
                  variant: "outline",
                  size: "sm",
                  className: "w-full mt-2",
                })}
              >
                Sign in to Save &amp; Order
              </Link>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Save & Order Modal */}
      {orderModalOpen && lastSavedRecipe ? (
        <div
          role="dialog"
          aria-modal="true"
          className="nc-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setOrderModalOpen(false)}
        >
          <div
            className="nc-modal-in w-full max-w-md space-y-5 rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <Badge variant="secondary">Recipe Saved</Badge>
              <h2 className="font-display text-2xl font-medium text-foreground">
                Place Prototype Order
              </h2>
              <p className="text-xs text-muted-foreground">
                Orders create an immutable recipe &amp; nutrition snapshot in PostgreSQL.
                Payments are simulated locally.
              </p>
            </div>

            <div className="rounded-2xl bg-surface-muted p-4 text-sm">
              <p className="font-semibold text-foreground">{lastSavedRecipe.title}</p>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {servings} servings · {lastSavedRecipe.nutrition.perServing.calories ?? "—"} kcal/serv.
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">
                  Delivery Address
                </label>
                <input
                  type="text"
                  value={effectiveDeliveryAddress}
                  onChange={(e) => {
                    setAddressEdited(true);
                    setDeliveryAddress(e.target.value);
                  }}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">
                  Payment Method (Simulated)
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="ONLINE_PAYMENT">Online Payment (Simulated)</option>
                  <option value="CASH_ON_DELIVERY">Cash on Delivery (Simulated)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" size="md" onClick={() => setOrderModalOpen(false)}>
                Keep Editing
              </Button>
              <Button
                variant="primary"
                size="md"
                disabled={placingOrder}
                onClick={() => void handlePlaceOrder()}
              >
                {placingOrder ? "Placing Order..." : "Confirm Order"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
