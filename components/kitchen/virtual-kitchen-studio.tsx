"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useState,
  useSyncExternalStore,
} from "react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  SelectedIngredientPanel,
  StationNavBar,
  StationWorkflowPanel,
  ToolRackBar,
} from "@/components/kitchen/kitchen-hud-panels";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import {
  getIngredientDef,
  KITCHEN_STATION_ORDER,
  KITCHEN_STATIONS,
  KITCHEN_TOOLS,
  type CameraViewId,
  type KitchenToolId,
  type StationId,
} from "@/lib/kitchen/catalog";
import {
  createInitialKitchenState,
  getRecipeProgressSummary,
  kitchenReducer,
  type KitchenAction,
} from "@/lib/kitchen/engine";
import {
  getKitchenSoundEnabled,
  playKitchenSound,
  setKitchenSoundEnabled,
} from "@/lib/kitchen/sound";
import { KITCHEN_HANDOFF_KEY } from "@/lib/kitchen/supermarket-catalog";
import { calculateRecipeNutrition } from "@/lib/nutrition/calculator";
import { formatCurrency } from "@/lib/orders/state-machine";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  subscribeTheme,
} from "@/lib/theme";
import type { IngredientDTO, MeasurementUnit, PaymentMethod, RecipeDTO } from "@/types/domain";

const KitchenScene = dynamic(
  () => import("@/components/kitchen/kitchen-scene").then((m) => m.KitchenScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-[1.75rem] bg-surface-muted p-6 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-foreground">
          Preparing your 5-station 3D Virtual Kitchen...
        </p>
      </div>
    ),
  }
);

const CATEGORIES = ["all", "grain", "protein", "produce", "dairy", "fruit", "fat", "spice"] as const;

export function VirtualKitchenStudio() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const [state, rawDispatch] = useReducer(
    kitchenReducer,
    undefined,
    createInitialKitchenState
  );

  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setSoundEnabled(getKitchenSoundEnabled());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setKitchenSoundEnabled(next);
      if (next) playKitchenSound("utensil", true);
      return next;
    });
  }, []);

  const dispatch = useCallback(
    (action: KitchenAction) => {
      if (action.type === "PERFORM_PREP") {
        playKitchenSound(action.action === "pour" || action.action === "measure" ? "place" : "cut", soundEnabled);
      } else if (action.type === "SELECT_TOOL") {
        playKitchenSound("utensil", soundEnabled);
      } else if (action.type === "ADD_INGREDIENT" || action.type === "MOVE_ITEM_TO_POSITION" || action.type === "TRANSFER_TO_CONTAINER") {
        playKitchenSound("place", soundEnabled);
      } else if (action.type === "TOGGLE_COOKING" || action.type === "STIR_COOK") {
        playKitchenSound("sizzle", soundEnabled);
      } else if (action.type === "FINALIZE_PLATE" || action.type === "FINISH_COOKING") {
        playKitchenSound("complete", soundEnabled);
      } else if (action.type === "STIR_MIX") {
        playKitchenSound("utensil", soundEnabled);
      }
      rawDispatch(action);
    },
    [soundEnabled]
  );

  const [catalog, setCatalog] = useState<IngredientDTO[]>([]);
  const [recipes, setRecipes] = useState<RecipeDTO[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [leftTab, setLeftTab] = useState<"pantry" | "recipe">("pantry");
  const [rightTab, setRightTab] = useState<"workspace" | "nutrition" | "log">("workspace");

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  // Save & Order modals
  const [saving, setSaving] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [lastSavedRecipe, setLastSavedRecipe] = useState<RecipeDTO | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState("742 Evergreen Terrace, Apt 4B");
  const [addressEdited, setAddressEdited] = useState(false);
  const effectiveDeliveryAddress = addressEdited
    ? deliveryAddress
    : user?.address || deliveryAddress;
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("ONLINE_PAYMENT");
  const [placingOrder, setPlacingOrder] = useState(false);

  // Load real PostgreSQL ingredients & recipes
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/ingredients", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/recipes", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(
        ([ingJson, recJson]: [
          { ok?: boolean; data?: { ingredients: IngredientDTO[] } } | null,
          { ok?: boolean; data?: { recipes: RecipeDTO[] } } | null,
        ]) => {
          if (!active) return;
          if (ingJson?.ok && ingJson.data?.ingredients) {
            setCatalog(ingJson.data.ingredients);
          }
          if (recJson?.ok && recJson.data?.recipes) {
            setRecipes(recJson.data.recipes);
            if (recJson.data.recipes.length > 0) {
              rawDispatch({ type: "LOAD_RECIPE", recipe: recJson.data.recipes[0]! });
            }
          }

          // Import staged pantry ingredients sent from /supermarket if present
          try {
            const rawHandoff = window.sessionStorage.getItem(KITCHEN_HANDOFF_KEY);
            if (rawHandoff) {
              const parsed = JSON.parse(rawHandoff) as Array<{
                ingredient: IngredientDTO;
                quantity: number;
                unit: MeasurementUnit;
              }>;
              if (Array.isArray(parsed) && parsed.length > 0) {
                parsed.forEach((entry) => {
                  rawDispatch({
                    type: "ADD_INGREDIENT",
                    ingredient: entry.ingredient,
                    quantity: entry.quantity,
                    unit: entry.unit,
                  });
                });
                window.sessionStorage.removeItem(KITCHEN_HANDOFF_KEY);
                showToast({
                  title: `Imported ${parsed.length} pantry item${parsed.length === 1 ? "" : "s"}`,
                  description: "Placed at their compatible kitchen stations.",
                  tone: "success",
                });
              }
            }
          } catch {
            // Ignore session storage errors
          }
        }
      )
      .catch(() => {
        showToast({
          title: "Could not load kitchen catalog",
          description: "Verify PostgreSQL is running and seeded.",
        });
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  // Clear ephemeral 3D tool animation once duration passes
  useEffect(() => {
    if (!state.animation) return;
    const timer = window.setTimeout(() => {
      rawDispatch({ type: "CLEAR_ANIMATION" });
    }, state.animation.durationMs);
    return () => window.clearTimeout(timer);
  }, [state.animation]);

  // Keyboard shortcuts for stations (0 overview, 1-5 stations, Esc drop/deselect)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key === "Escape") {
        if (state.heldItemId) rawDispatch({ type: "PICK_UP_ITEM", uid: null });
        else rawDispatch({ type: "SELECT_ITEM", uid: null });
      } else if (event.key === "0") {
        rawDispatch({ type: "SET_STATION", station: "overview" });
      } else if (["1", "2", "3", "4", "5"].includes(event.key)) {
        const idx = Number(event.key) - 1;
        const st = KITCHEN_STATION_ORDER[idx];
        if (st) rawDispatch({ type: "SET_STATION", station: st });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.heldItemId]);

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
        state.items.map((item) => ({
          ingredient: item.ingredient,
          quantity: item.quantity,
          unit: item.unit,
        })),
        state.servings
      ),
    [state.items, state.servings]
  );

  const progress = useMemo(() => getRecipeProgressSummary(state), [state]);
  const selectedItem = state.items.find((i) => i.uid === state.selectedItemId) ?? null;
  const estimatedTotalCents = Math.max(699, nutrition.estimatedPriceCents + 350);

  const handleSelectStation = useCallback((station: CameraViewId) => {
    rawDispatch({ type: "SET_STATION", station });
  }, []);

  const handleSelectTool = useCallback((toolId: KitchenToolId) => {
    playKitchenSound("utensil", soundEnabled);
    rawDispatch({ type: "SELECT_TOOL", toolId });
  }, [soundEnabled]);

  const handleDropAtStation = useCallback(
    (station: StationId) => {
      if (!state.heldItemId) return;
      dispatch({ type: "MOVE_ITEM_TO_POSITION", uid: state.heldItemId, station });
    },
    [state.heldItemId, dispatch]
  );

  const handleMoveHeldItem = useCallback(
    (uid: string, station: StationId, offsetX: number, offsetZ: number) => {
      rawDispatch({ type: "DRAG_ITEM_PREVIEW", uid, station, offsetX, offsetZ });
    },
    []
  );

  const handleCookTick = useCallback((deltaSec: number) => {
    rawDispatch({ type: "COOK_TICK", deltaSec });
  }, []);

  const saveRecipeToDb = async (): Promise<RecipeDTO | null> => {
    if (!user) {
      showToast({
        title: "Sign in required",
        description: "Sign in to save your Virtual Kitchen recipe to PostgreSQL.",
      });
      router.push("/login");
      return null;
    }

    if (state.items.length === 0) {
      dispatch({
        type: "SET_STATION",
        station: "pantry",
      });
      showToast({
        title: "Kitchen is empty",
        description: "Add at least one ingredient before saving.",
      });
      return null;
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const unlinked = state.items.filter((i) => !uuidRegex.test(i.ingredient.id));
    if (unlinked.length > 0) {
      playKitchenSound("invalid", soundEnabled);
      showToast({
        title: "Seeded DB link required",
        description: `Remove virtual-only item "${unlinked[0]!.ingredient.name}" or re-seed PostgreSQL to persist it.`,
      });
      return null;
    }

    setSaving(true);
    try {
      const stepsPayload = state.activeRecipe?.steps.length
        ? state.activeRecipe.steps.map((s, idx) => ({
            stepNumber: idx + 1,
            instructions: s.instructions,
            durationMinutes: s.durationMinutes,
          }))
        : [
            {
              stepNumber: 1,
              instructions: "Prepare ingredients on the Cutting & Prep station using appropriate knives.",
              durationMinutes: 5,
            },
            {
              stepNumber: 2,
              instructions: "Combine ingredients at the Mixing Station and cook as needed on the Induction Range.",
              durationMinutes: 10,
            },
            {
              stepNumber: 3,
              instructions: `Plate on ${KITCHEN_TOOLS[state.platingVessel].name}${
                state.garnishes.length > 0 ? ` and garnish with ${state.garnishes.join(", ")}.` : "."
              }`,
              durationMinutes: 2,
            },
          ];

      const res = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: state.recipeTitle.trim() || "Custom Virtual Kitchen Recipe",
          description: `Prepared in NutriCraft 3D Virtual Kitchen (${state.items.length} ingredients, ${progress.completionPercent}% workflow completed).`,
          servings: state.servings,
          prepMinutes: Math.max(10, state.items.length * 4),
          cookMinutes: state.items.some((i) => i.cookState !== "raw") ? 15 : 0,
          difficulty: state.items.length > 5 ? "moderate" : "easy",
          category: state.recipeCategory,
          isPublic: false,
          ingredients: state.items.map((item, idx) => ({
            ingredientId: item.ingredient.id,
            quantity: String(item.quantity),
            unit: item.unit,
            displayOrder: idx,
            preparationNote:
              item.prepState !== "whole" || item.cookState !== "raw"
                ? [item.prepState !== "whole" ? item.prepState : null, item.cookState !== "raw" ? item.cookState : null]
                    .filter(Boolean)
                    .join(", ")
                : null,
          })),
          steps: stepsPayload,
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
      setRecipes((prev) => [json.data!.recipe, ...prev]);
      showToast({
        title: "Saved to PostgreSQL!",
        description: `"${json.data.recipe.title}" is persisted with your prep notes.`,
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

  const handleSaveAndOrder = async () => {
    const saved = await saveRecipeToDb();
    if (saved) setOrderModalOpen(true);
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
          servings: state.servings,
          deliveryAddress: effectiveDeliveryAddress,
          paymentMethod,
          customerNotes: `Prepared in 3D Virtual Kitchen (${state.platingVessel.replace("_", " ")}).`,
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
        description: "Redirecting to live tracking & simulated payment.",
        tone: "success",
      });
      router.push("/orders");
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Premium Studio Command Header */}
      <div className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-soft)] lg:flex-row lg:items-center lg:justify-between lg:px-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">5-Station 3D Studio</Badge>
            <Badge variant="secondary">Live Nutrition</Badge>
            <Badge variant="outline" className="tabular-nums">
              Workflow {progress.completionPercent}%
            </Badge>
          </div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
            Virtual Kitchen
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">
          <input
            aria-label="Recipe name"
            type="text"
            value={state.recipeTitle}
            onChange={(e) => dispatch({ type: "SET_RECIPE_META", title: e.target.value })}
            placeholder="Recipe title..."
            className="h-9 w-44 rounded-full border border-border bg-background px-3.5 text-xs text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 xl:w-52"
          />
          <Button
            variant="ghost"
            size="sm"
            aria-pressed={soundEnabled}
            title={soundEnabled ? "Mute kitchen sound cues" : "Enable kitchen sound cues"}
            onClick={toggleSound}
          >
            {soundEnabled ? "🔊" : "🔇"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dispatch({ type: "RESET_KITCHEN" })}
          >
            Reset
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={() => void saveRecipeToDb()}
          >
            {saving ? "Saving..." : "Save Recipe"}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={saving}
            onClick={() => void handleSaveAndOrder()}
          >
            Save &amp; Order
          </Button>
        </div>
      </div>

      {/* Interactive Tool Rack */}
      <ToolRackBar
        activeTool={state.activeTool}
        selectedItem={selectedItem}
        onSelectTool={handleSelectTool}
      />

      {/* Contextual Action / Validation Feedback Banner */}
      {state.feedback ? (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2 text-xs transition-colors",
            state.feedback.tone === "success"
              ? "border-secondary/35 bg-secondary-soft/75 text-secondary"
              : state.feedback.tone === "warning" || state.feedback.tone === "error"
              ? "border-accent-warm/45 bg-accent-warm-soft text-foreground"
              : "border-border bg-surface text-foreground"
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{state.feedback.message}</span>
            {state.feedback.hint ? (
              <span className="text-muted-foreground">· {state.feedback.hint}</span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => dispatch({ type: "CLEAR_FEEDBACK" })}
            className="text-[11px] opacity-70 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Main 3-Column Interactive Studio Workbench */}
      <div className="grid gap-4 xl:grid-cols-12">
        {/* LEFT COLUMN: Pantry Catalog & Real Recipe Checklist */}
        <Card className="flex max-h-[690px] flex-col overflow-hidden xl:col-span-3">
          <div className="flex gap-1 border-b border-border/70 p-2">
            {(["pantry", "recipe"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLeftTab(tab)}
                className={cn(
                  "flex-1 rounded-xl px-3 py-2 text-xs font-semibold capitalize transition-colors cursor-pointer",
                  leftTab === tab
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                )}
              >
                {tab === "pantry" ? `Pantry (${catalog.length})` : `Recipes (${recipes.length})`}
              </button>
            ))}
          </div>

          {leftTab === "pantry" ? (
            <>
              <CardHeader className="space-y-2.5 border-b border-border/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href="/supermarket"
                    className="inline-flex w-full items-center justify-center rounded-xl border border-secondary/35 bg-secondary-soft/75 px-3 py-1.5 text-[11px] font-semibold text-secondary transition-colors hover:bg-secondary-soft"
                  >
                    Browse 72-Item Supermarket →
                  </Link>
                </div>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ingredients..."
                  className="h-9 w-full rounded-full border border-border bg-background px-3 text-xs text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                />
                <div className="nc-no-scrollbar flex gap-1 overflow-x-auto pb-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium capitalize cursor-pointer",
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

              <CardContent className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
                {loadingData ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Loading PostgreSQL pantry...
                  </p>
                ) : filteredCatalog.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    No matching ingredients.
                  </p>
                ) : (
                  filteredCatalog.map((ing) => {
                    const def = getIngredientDef(ing);
                    return (
                      <button
                        key={ing.id}
                        type="button"
                        onClick={() => dispatch({ type: "ADD_INGREDIENT", ingredient: ing })}
                        className="flex w-full items-center gap-2.5 rounded-2xl border border-border bg-surface-muted/35 p-2 text-left transition-all hover:border-primary/40 hover:bg-primary-soft/35 cursor-pointer"
                      >
                        <span
                          aria-hidden="true"
                          className="h-7 w-7 shrink-0 rounded-lg border border-black/10 shadow-xs"
                          style={{ backgroundColor: def.primaryColor }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {ing.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground tabular-nums">
                            {ing.calories ?? "—"} kcal ·{" "}
                            {def.canCut ? "Cut" : def.canPour ? "Pour" : "Measure"}
                            {def.canCook ? " · Cook" : ""}
                          </p>
                        </div>
                        <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-primary">
                          +
                        </span>
                      </button>
                    );
                  })
                )}
              </CardContent>
            </>
          ) : (
            <CardContent className="flex-1 space-y-3 overflow-y-auto p-3">
              {/* Recipe switcher */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Load PostgreSQL Recipe
                </p>
                <div className="space-y-1.5">
                  {recipes.map((r) => {
                    const active = state.activeRecipe?.id === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => dispatch({ type: "LOAD_RECIPE", recipe: r })}
                        className={cn(
                          "w-full rounded-2xl border p-2.5 text-left transition-colors cursor-pointer",
                          active
                            ? "border-primary bg-primary-soft/45"
                            : "border-border bg-surface-muted/35 hover:border-border-strong"
                        )}
                      >
                        <p className="text-xs font-semibold text-foreground">{r.title}</p>
                        <p className="text-[10px] text-muted-foreground capitalize tabular-nums">
                          {r.category} · {r.ingredients.length} ingredients ·{" "}
                          {r.nutrition.perServing.calories ?? "—"} kcal/serv.
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Recipe Progress Checklist */}
              {state.activeRecipe ? (
                <div className="space-y-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Ingredient Checklist
                    </p>
                    <span className="text-[11px] font-semibold text-secondary tabular-nums">
                      {progress.completionPercent}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-secondary transition-all duration-300"
                      style={{ width: `${progress.completionPercent}%` }}
                    />
                  </div>
                  <ul className="space-y-1.5">
                    {progress.checklist.map((item) => (
                      <li
                        key={item.ingredientId}
                        className="rounded-xl border border-border bg-surface-muted/40 p-2 text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={cn("font-medium", !item.present && "text-primary")}>
                            {item.present ? "✓ " : "○ "}
                            {item.name}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {item.requiredQty} {item.unit}
                          </span>
                        </div>
                        <div className="mt-1 flex gap-1 text-[9px] uppercase tracking-wider">
                          <span className={item.prepped ? "text-secondary font-semibold" : "text-muted-foreground/60"}>
                            Prep
                          </span>
                          <span>·</span>
                          <span className={item.cooked ? "text-accent-warm font-semibold" : "text-muted-foreground/60"}>
                            Cook
                          </span>
                          <span>·</span>
                          <span className={item.plated ? "text-primary font-semibold" : "text-muted-foreground/60"}>
                            Plate
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {progress.missingNames.length > 0 ? (
                    <p className="rounded-xl border border-accent-warm/40 bg-accent-warm-soft p-2 text-[10px]">
                      Missing: {progress.missingNames.join(", ")}
                    </p>
                  ) : null}

                  {state.activeRecipe.steps.length > 0 ? (
                    <div className="space-y-1.5 border-t border-border pt-2.5">
                      <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Recipe Steps
                      </p>
                      <ol className="space-y-1.5 text-[11px] text-muted-foreground">
                        {state.activeRecipe.steps.map((s) => (
                          <li key={s.id} className="leading-snug">
                            <span className="font-semibold text-foreground">{s.stepNumber}.</span>{" "}
                            {s.instructions}
                          </li>
                        ))}
                      </ol>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          )}
        </Card>

        {/* CENTER COLUMN: 3D 5-Station Scene + Station Camera Bar */}
        <div className="flex flex-col gap-3 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-3 py-2 shadow-[var(--shadow-soft)]">
            <StationNavBar state={state} onSelectStation={handleSelectStation} />
          </div>

          <div className="relative h-[430px] w-full rounded-[1.75rem] border border-border shadow-[var(--shadow-elevated)] sm:h-[520px] xl:h-[560px]">
            <KitchenScene
              state={state}
              isDark={theme === "dark"}
              onSelectItem={(uid) => dispatch({ type: "SELECT_ITEM", uid })}
              onSelectTool={handleSelectTool}
              onDropAtStation={handleDropAtStation}
              onMoveHeldItem={handleMoveHeldItem}
              onCookTick={handleCookTick}
            />

            {/* Pure 2D Overlay HUD (ZERO Drei <Html> portals — React 19 safe) */}
            <div className="pointer-events-none absolute top-3.5 right-3.5 left-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="glass">
                  {state.activeStation === "overview"
                    ? "Panoramic View"
                    : KITCHEN_STATIONS[state.activeStation].label}
                </Badge>
                <Badge variant="glass">
                  {state.items.length} {state.items.length === 1 ? "item" : "items"}
                </Badge>
              </div>

              {state.heldItemId ? (
                <Badge variant="primary" className="shadow-md">
                  Drag across counter or click a station pad to drop
                </Badge>
              ) : selectedItem ? (
                <Badge variant="glass">
                  {selectedItem.ingredient.name} · {selectedItem.prepState}
                  {selectedItem.cookState !== "raw" ? ` · ${selectedItem.cookState}` : ""}
                </Badge>
              ) : (
                <Badge variant="glass">Keys 1–5 switch stations · 0 overview</Badge>
              )}
            </div>

            <div className="pointer-events-none absolute right-3.5 bottom-3.5 left-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/90">
              <span className="rounded-full bg-black/55 px-3 py-1 backdrop-blur-xs">
                {state.activeStation === "overview"
                  ? "Pantry · Cutting · Mixing · Cooking · Plating"
                  : KITCHEN_STATIONS[state.activeStation].subtitle}
              </span>
              {state.animation ? (
                <span className="rounded-full bg-primary px-3 py-1 font-semibold text-white shadow-sm">
                  {state.animation.type === "cut"
                    ? `Performing ${state.animation.prepAction ?? "cut"}...`
                    : state.animation.type === "mix"
                    ? "Mixing bowl ingredients..."
                    : state.animation.type === "cook_stir"
                    ? "Stirring cookware..."
                    : state.animation.type === "garnish"
                    ? "Applying garnish..."
                    : "Plating dish..."}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-2.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5">
                <span className="font-medium text-foreground">Category:</span>
                <select
                  value={state.recipeCategory}
                  onChange={(e) =>
                    dispatch({
                      type: "SET_RECIPE_META",
                      category: e.target.value as "breakfast" | "lunch" | "dinner" | "snack",
                    })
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
                  value={state.servings}
                  onChange={(e) =>
                    dispatch({
                      type: "SET_RECIPE_META",
                      servings: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-14 rounded-lg border border-border bg-background px-2 py-1 text-xs text-foreground tabular-nums"
                />
              </label>
            </div>
            <span className="tabular-nums">
              Est. Order: <strong className="text-secondary">{formatCurrency(estimatedTotalCents)}</strong>
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: Contextual Actions, Live Nutrition, & Activity Log */}
        <Card className="flex max-h-[690px] flex-col overflow-hidden xl:col-span-3">
          <div className="flex gap-1 border-b border-border/70 p-2">
            {(["workspace", "nutrition", "log"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRightTab(tab)}
                className={cn(
                  "flex-1 rounded-xl px-2 py-2 text-[11px] font-semibold capitalize transition-colors cursor-pointer",
                  rightTab === tab
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                )}
              >
                {tab === "workspace"
                  ? "Prep & Cook"
                  : tab === "nutrition"
                  ? `${nutrition.perServing.calories ?? "—"} kcal`
                  : `Log (${state.activityLog.length})`}
              </button>
            ))}
          </div>

          <CardContent className="flex-1 space-y-3 overflow-y-auto p-3">
            {rightTab === "workspace" ? (
              <>
                {selectedItem ? (
                  <SelectedIngredientPanel
                    item={selectedItem}
                    state={state}
                    dispatch={dispatch}
                  />
                ) : (
                  <div className="rounded-2xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                    Click any ingredient in the 3D scene or select one below to cut,
                    measure, move, or rotate it.
                  </div>
                )}

                {/* Quick Item Selector Chips */}
                {state.items.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {state.items.map((item) => (
                      <button
                        key={item.uid}
                        type="button"
                        onClick={() => dispatch({ type: "SELECT_ITEM", uid: item.uid })}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium cursor-pointer",
                          item.uid === state.selectedItemId
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-surface text-foreground hover:border-primary/40"
                        )}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: item.ingredient.colorHex }}
                        />
                        {item.ingredient.name.split(",")[0]}
                      </button>
                    ))}
                  </div>
                ) : null}

                <StationWorkflowPanel state={state} dispatch={dispatch} />
              </>
            ) : null}

            {rightTab === "nutrition" ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Deterministic Nutrition</CardTitle>
                  <Badge variant={nutrition.isComplete ? "secondary" : "warm"} className="text-[10px]">
                    {nutrition.isComplete ? "Complete" : "Partial"}
                  </Badge>
                </div>

                <div className="rounded-2xl bg-primary-soft/75 p-4 text-center">
                  <p className="text-[10px] font-semibold tracking-[0.14em] text-primary uppercase">
                    Per Serving ({state.servings})
                  </p>
                  <p className="mt-1 font-display text-3xl font-medium text-foreground tabular-nums">
                    {nutrition.perServing.calories ?? "—"}{" "}
                    <span className="text-sm font-normal text-muted-foreground">kcal</span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-secondary tabular-nums">
                    Total batch: {nutrition.total.calories ?? "—"} kcal
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-secondary-soft p-2.5">
                    <p className="text-[10px] font-semibold text-secondary uppercase">Protein</p>
                    <p className="text-sm font-bold text-foreground tabular-nums">
                      {nutrition.perServing.proteinGrams ?? "—"}g
                    </p>
                  </div>
                  <div className="rounded-xl bg-accent-warm-soft p-2.5">
                    <p className="text-[10px] font-semibold text-accent-warm uppercase">Carbs</p>
                    <p className="text-sm font-bold text-foreground tabular-nums">
                      {nutrition.perServing.carbsGrams ?? "—"}g
                    </p>
                  </div>
                  <div className="rounded-xl bg-primary-soft p-2.5">
                    <p className="text-[10px] font-semibold text-primary uppercase">Fat</p>
                    <p className="text-sm font-bold text-foreground tabular-nums">
                      {nutrition.perServing.fatGrams ?? "—"}g
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs tabular-nums">
                  {[
                    { label: "Fiber", value: `${nutrition.perServing.fiberGrams ?? "—"} g` },
                    { label: "Sugar", value: `${nutrition.perServing.sugarGrams ?? "—"} g` },
                    { label: "Sodium", value: `${nutrition.perServing.sodiumMilligrams ?? "—"} mg` },
                  ].map((m) => (
                    <div key={m.label} className="flex justify-between rounded-xl bg-surface-muted/55 px-3 py-2">
                      <span className="text-muted-foreground">{m.label}</span>
                      <span className="font-semibold text-foreground">{m.value}</span>
                    </div>
                  ))}
                </div>

                {nutrition.missingIngredients.length > 0 ? (
                  <div className="rounded-xl border border-accent-warm/35 bg-accent-warm-soft p-2.5 text-[11px]">
                    <p className="font-semibold">Conversion / Unknown notes</p>
                    <ul className="mt-1 space-y-0.5 text-muted-foreground">
                      {nutrition.missingIngredients.map((m) => (
                        <li key={m.ingredientId}>
                          {m.name}: {m.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {!user ? (
                  <Link
                    href="/login"
                    className={buttonStyles({ variant: "outline", size: "sm", className: "w-full" })}
                  >
                    Sign in to Save &amp; Order
                  </Link>
                ) : null}
              </div>
            ) : null}

            {rightTab === "log" ? (
              <div className="space-y-2">
                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Kitchen Activity Log
                </p>
                {state.activityLog.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Perform actions in the kitchen to see your timeline.
                  </p>
                ) : (
                  state.activityLog.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-border bg-surface-muted/40 p-2.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "font-semibold",
                            entry.tone === "success"
                              ? "text-secondary"
                              : entry.tone === "warning" || entry.tone === "error"
                              ? "text-primary"
                              : "text-foreground"
                          )}
                        >
                          {entry.tone.toUpperCase()}
                        </span>
                        <span className="text-[10px] text-muted-foreground tabular-nums">
                          {entry.timeLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-foreground">{entry.message}</p>
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Save & Order Modal */}
      {orderModalOpen && lastSavedRecipe ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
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
                Creates an immutable recipe &amp; nutrition snapshot in PostgreSQL.
                Payments are simulated locally.
              </p>
            </div>

            <div className="rounded-2xl bg-surface-muted p-4 text-sm">
              <p className="font-semibold text-foreground">{lastSavedRecipe.title}</p>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {state.servings} servings ·{" "}
                {lastSavedRecipe.nutrition.perServing.calories ?? "—"} kcal/serv. ·{" "}
                {state.garnishes.length} garnish{state.garnishes.length === 1 ? "" : "es"}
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
                Keep Cooking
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
