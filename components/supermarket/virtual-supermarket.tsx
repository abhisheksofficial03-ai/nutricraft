"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import {
  getSupermarketCapabilities,
  KITCHEN_HANDOFF_KEY,
  PANTRY_STORAGE_KEY,
  SUPERMARKET_CATEGORIES,
  SUPERMARKET_ITEMS,
  supermarketItemToIngredientDTO,
  type PantryBasketItem,
  type SupermarketCategoryId,
  type SupermarketItem,
} from "@/lib/kitchen/supermarket-catalog";
import { formatCurrency } from "@/lib/orders/state-machine";
import { normalizeIngredientName } from "@/lib/validation/common";
import type { IngredientDTO, MeasurementUnit } from "@/types/domain";

const ORIGINS = ["All", "Indian", "Global", "Mediterranean", "Asian"] as const;
const UNITS: readonly MeasurementUnit[] = ["g", "kg", "ml", "l", "cup", "tbsp", "tsp", "piece", "oz"];

function defaultQty(unit: MeasurementUnit): number {
  if (unit === "piece" || unit === "tbsp" || unit === "tsp" || unit === "cup") return 1;
  if (unit === "kg" || unit === "l") return 0.5;
  return 100;
}

function loadSavedPantry(): PantryBasketItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PANTRY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is PantryBasketItem =>
        Boolean(entry && typeof entry === "object" && "item" in entry && "quantity" in entry && "unit" in entry)
    );
  } catch {
    return [];
  }
}

export function VirtualSupermarket() {
  const router = useRouter();
  const { showToast } = useToast();

  const [dbIngredients, setDbIngredients] = useState<IngredientDTO[]>([]);
  const [dbLoaded, setDbLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<SupermarketCategoryId>("all");
  const [activeOrigin, setActiveOrigin] = useState<(typeof ORIGINS)[number]>("All");
  const [pantry, setPantry] = useState<PantryBasketItem[]>([]);
  const [pantryHydrated, setPantryHydrated] = useState(false);
  const [basketOpen, setBasketOpen] = useState(false);

  // Detail modal state
  const [selectedItem, setSelectedItem] = useState<SupermarketItem | null>(null);
  const [modalQty, setModalQty] = useState<number>(100);
  const [modalUnit, setModalUnit] = useState<MeasurementUnit>("g");

  // Load saved pantry from localStorage safely after mount
  useEffect(() => {
    const id = window.setTimeout(() => {
      setPantry(loadSavedPantry());
      setPantryHydrated(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  // Persist pantry updates
  useEffect(() => {
    if (!pantryHydrated) return;
    try {
      window.localStorage.setItem(PANTRY_STORAGE_KEY, JSON.stringify(pantry));
    } catch {
      // Ignore storage quota / privacy mode issues
    }
  }, [pantry, pantryHydrated]);

  // Link supermarket items against live PostgreSQL catalog
  useEffect(() => {
    let active = true;
    fetch("/api/ingredients", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; data?: { ingredients: IngredientDTO[] } } | null) => {
        if (active && json?.ok && json.data?.ingredients) {
          setDbIngredients(json.data.ingredients);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setDbLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const dbNormSet = useMemo(
    () => new Set(dbIngredients.map((d) => normalizeIngredientName(d.name))),
    [dbIngredients]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: SUPERMARKET_ITEMS.length };
    for (const item of SUPERMARKET_ITEMS) {
      counts[item.aisle] = (counts[item.aisle] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SUPERMARKET_ITEMS.filter((item) => {
      if (activeCategory !== "all" && item.aisle !== activeCategory) return false;
      if (activeOrigin !== "All" && item.origin !== activeOrigin) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.origin.toLowerCase().includes(q) ||
        item.aisle.toLowerCase().replace("_", " ").includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [search, activeCategory, activeOrigin]);

  const pantryIds = useMemo(() => new Set(pantry.map((p) => p.item.id)), [pantry]);

  const totalEstimateCents = useMemo(
    () =>
      pantry.reduce((sum, entry) => {
        const multiplier =
          entry.unit === "g" || entry.unit === "ml"
            ? Math.max(0.5, entry.quantity / 100)
            : entry.unit === "kg" || entry.unit === "l"
            ? Math.max(1, entry.quantity * 10)
            : Math.max(1, entry.quantity);
        return sum + Math.round(entry.item.pricePerUnitCents * multiplier);
      }, 0),
    [pantry]
  );

  const openDetails = (item: SupermarketItem) => {
    const existing = pantry.find((p) => p.item.id === item.id);
    setSelectedItem(item);
    setModalUnit(existing?.unit ?? item.defaultUnit);
    setModalQty(existing?.quantity ?? defaultQty(item.defaultUnit));
  };

  const addToPantry = (item: SupermarketItem, qty?: number, unit?: MeasurementUnit) => {
    const finalUnit = unit ?? item.defaultUnit;
    const finalQty = Math.max(0.1, qty ?? defaultQty(finalUnit));
    setPantry((prev) => {
      const idx = prev.findIndex((p) => p.item.id === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { item, quantity: finalQty, unit: finalUnit, addedAt: Date.now() };
        return next;
      }
      return [{ item, quantity: finalQty, unit: finalUnit, addedAt: Date.now() }, ...prev];
    });
    showToast({
      title: `Added to Pantry`,
      description: `${item.name} (${finalQty} ${finalUnit}) is ready for your Virtual Kitchen.`,
      tone: "success",
    });
  };

  const removeFromPantry = (itemId: string) => {
    setPantry((prev) => prev.filter((p) => p.item.id !== itemId));
  };

  const updatePantryQty = (itemId: string, quantity: number, unit?: MeasurementUnit) => {
    setPantry((prev) =>
      prev.map((p) =>
        p.item.id === itemId
          ? {
              ...p,
              quantity: Math.max(0.1, Number.isFinite(quantity) ? quantity : p.quantity),
              unit: unit ?? p.unit,
            }
          : p
      )
    );
  };

  const sendToKitchen = (itemsToSend: PantryBasketItem[]) => {
    if (itemsToSend.length === 0) {
      showToast({
        title: "Pantry basket is empty",
        description: "Add at least one ingredient before sending to the Virtual Kitchen.",
      });
      return;
    }
    const payload = itemsToSend.map((entry) => ({
      ingredient: supermarketItemToIngredientDTO(entry.item, dbIngredients),
      quantity: entry.quantity,
      unit: entry.unit,
    }));
    try {
      window.sessionStorage.setItem(KITCHEN_HANDOFF_KEY, JSON.stringify(payload));
    } catch {
      showToast({
        title: "Could not stage pantry transfer",
        description: "Your browser blocked session storage.",
      });
      return;
    }
    showToast({
      title: `Sending ${payload.length} ingredient${payload.length === 1 ? "" : "s"}`,
      description: "Opening the 3D Virtual Kitchen...",
      tone: "success",
    });
    router.push("/kitchen?from=supermarket");
  };

  const selectedCaps = selectedItem ? getSupermarketCapabilities(selectedItem) : null;
  const selectedIsDb = selectedItem
    ? dbNormSet.has(normalizeIngredientName(selectedItem.name))
    : false;

  return (
    <div className="min-w-0 max-w-full space-y-6">
      {/* Editorial Supermarket Banner */}
      <section className="nc-animate-in relative overflow-hidden rounded-[2rem] border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">Virtual Supermarket</Badge>
              <Badge variant="secondary">{SUPERMARKET_ITEMS.length} Curated Ingredients</Badge>
              <Badge variant="outline">{SUPERMARKET_CATEGORIES.length - 1} Aisles</Badge>
              <Badge variant="warm">
                {dbLoaded ? `${dbIngredients.length} Live DB Linked` : "Syncing DB…"}
              </Badge>
            </div>
            <h1 className="font-display text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              Shop the Pantry, Cook in 3D.
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Explore Indian staples, global produce, millets, seafood, dairy, sauces, and
              spices. Every item carries nutrition data, kitchen station compatibility, and
              supported tool actions — send your basket straight into the Virtual Kitchen.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant={pantry.length > 0 ? "primary" : "outline"}
              size="md"
              onClick={() => setBasketOpen(true)}
            >
              Pantry Basket ({pantry.length})
              {pantry.length > 0 ? ` · ${formatCurrency(totalEstimateCents)}` : ""}
            </Button>
            <Link
              href="/kitchen"
              className={buttonStyles({ variant: "dark", size: "md" })}
            >
              Open Virtual Kitchen
            </Link>
          </div>
        </div>

        {/* Visual Flow Ribbon */}
        <div className="mt-6 flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-surface-muted/55 px-4 py-2.5 text-[11px] font-medium text-muted-foreground">
          {["Supermarket", "Pantry Basket", "Virtual Kitchen", "Station", "Utensil", "Prep / Cook", "Recipe & Nutrition"].map(
            (step, idx, arr) => (
              <span key={step} className="inline-flex items-center gap-1.5">
                <span className={idx === 0 ? "font-semibold text-primary" : "text-foreground"}>
                  {step}
                </span>
                {idx < arr.length - 1 ? <span aria-hidden="true">→</span> : null}
              </span>
            )
          )}
        </div>
      </section>

      {/* Search & Origin Controls */}
      <div className="space-y-3 rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-soft)] sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search carrots, paneer, basmati, salmon, matcha, turmeric, tags..."
            className="h-11 w-full rounded-full border border-border bg-background px-4 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 md:max-w-lg"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            {ORIGINS.map((origin) => (
              <button
                key={origin}
                type="button"
                onClick={() => setActiveOrigin(origin)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  activeOrigin === origin
                    ? "border-secondary bg-secondary text-secondary-foreground"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground"
                )}
              >
                {origin}
              </button>
            ))}
          </div>
        </div>

        {/* 15 Aisle Pills */}
        <div className="nc-no-scrollbar flex max-w-full gap-1.5 overflow-x-auto pb-1">
          {SUPERMARKET_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            const count = categoryCounts[cat.id] ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-surface-muted/40 text-muted-foreground hover:border-border-strong hover:text-foreground"
                )}
              >
                <span>{cat.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums",
                    active ? "bg-white/25 text-white" : "bg-surface text-foreground"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
        <span>
          Showing <strong className="text-foreground tabular-nums">{filteredItems.length}</strong>{" "}
          of {SUPERMARKET_ITEMS.length} ingredients
        </span>
        {(search || activeCategory !== "all" || activeOrigin !== "All") ? (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setActiveCategory("all");
              setActiveOrigin("All");
            }}
            className="font-medium text-primary hover:underline cursor-pointer"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {/* Ingredient Grid */}
      {filteredItems.length === 0 ? (
        <Card className="border-dashed text-center">
          <CardContent className="py-14">
            <h2 className="font-display text-2xl font-medium text-foreground">
              No ingredients match your search
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Try clearing aisle or origin filters, or search for everyday ingredients like
              spinach, dal, avocado, or ghee.
            </p>
            <Button
              variant="outline"
              size="md"
              className="mt-5"
              onClick={() => {
                setSearch("");
                setActiveCategory("all");
                setActiveOrigin("All");
              }}
            >
              Reset All Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => {
            const caps = getSupermarketCapabilities(item);
            const inPantry = pantryIds.has(item.id);
            const isLinkedDb = dbNormSet.has(normalizeIngredientName(item.name));
            return (
              <article
                key={item.id}
                className="group flex h-full flex-col rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--shadow-card)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openDetails(item)}
                    className="flex min-w-0 items-center gap-3 text-left cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-black/10 shadow-xs transition-transform duration-200 group-hover:scale-105"
                      style={{ backgroundColor: item.colorHex }}
                    >
                      <span className="h-4 w-4 rounded-full bg-white/35 backdrop-blur-xs" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-base font-medium text-foreground group-hover:text-primary">
                        {item.name}
                      </h2>
                      <p className="text-[11px] text-muted-foreground">
                        {item.origin} · {caps.stationLabel.split("&")[0]!.trim()}
                      </p>
                    </div>
                  </button>
                  <span className="shrink-0 text-xs font-semibold text-secondary tabular-nums">
                    {formatCurrency(item.pricePerUnitCents)}
                  </span>
                </div>

                <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>

                {/* Capability pills */}
                <div className="mt-3 flex flex-wrap gap-1">
                  {caps.canCut ? <Badge variant="outline" className="px-2 py-0 text-[10px]">Cut</Badge> : null}
                  {caps.canCook ? <Badge variant="warm" className="px-2 py-0 text-[10px]">Cook</Badge> : null}
                  {caps.canPour ? <Badge variant="outline" className="px-2 py-0 text-[10px]">Pour</Badge> : null}
                  {caps.canMeasure ? <Badge variant="outline" className="px-2 py-0 text-[10px]">Measure</Badge> : null}
                  {isLinkedDb ? (
                    <Badge variant="secondary" className="px-2 py-0 text-[10px]">
                      DB
                    </Badge>
                  ) : null}
                </div>

                {/* Reference nutrition strip */}
                <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-surface-muted/70 px-2.5 py-2 text-center text-[11px] tabular-nums">
                  <div>
                    <p className="text-[9px] text-muted-foreground uppercase">kcal/100g</p>
                    <p className="font-semibold text-foreground">{item.calories ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-muted-foreground uppercase">Protein</p>
                    <p className="font-semibold text-secondary">
                      {item.proteinGrams != null ? `${item.proteinGrams}g` : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] text-muted-foreground uppercase">Carbs</p>
                    <p className="font-semibold text-accent-warm">
                      {item.carbsGrams != null ? `${item.carbsGrams}g` : "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex items-center gap-2 pt-3.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 flex-1 text-xs"
                    onClick={() => openDetails(item)}
                  >
                    Inspect
                  </Button>
                  <Button
                    variant={inPantry ? "secondary" : "primary"}
                    size="sm"
                    className="h-8 flex-1 text-xs"
                    onClick={() => (inPantry ? removeFromPantry(item.id) : addToPantry(item))}
                  >
                    {inPantry ? "✓ In Pantry" : "+ Add"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Ingredient Inspector Modal */}
      {selectedItem && selectedCaps ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="nc-modal-in max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-black/10 shadow-sm"
                  style={{ backgroundColor: selectedItem.colorHex }}
                >
                  <span className="h-5 w-5 rounded-full bg-white/35" />
                </div>
                <div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="primary" className="text-[10px]">
                      {selectedItem.origin}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] capitalize">
                      {selectedItem.aisle.replace("_", " ")}
                    </Badge>
                    <Badge variant={selectedIsDb ? "secondary" : "warm"} className="text-[10px]">
                      {selectedIsDb ? "PostgreSQL Linked" : "Virtual Archetype"}
                    </Badge>
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-medium text-foreground">
                    {selectedItem.name}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close inspector"
                onClick={() => setSelectedItem(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-muted text-foreground cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {selectedItem.description}
            </p>

            {/* Reference Nutrition per 100g */}
            <div className="mt-4 rounded-2xl border border-border bg-surface-muted/45 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Reference Nutrition (per 100g)
                </p>
                <span className="text-[10px] text-muted-foreground">Prototype demo data</span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs tabular-nums sm:grid-cols-7">
                {[
                  { label: "kcal", val: selectedItem.calories },
                  { label: "Prot", val: selectedItem.proteinGrams != null ? `${selectedItem.proteinGrams}g` : null },
                  { label: "Carb", val: selectedItem.carbsGrams != null ? `${selectedItem.carbsGrams}g` : null },
                  { label: "Fat", val: selectedItem.fatGrams != null ? `${selectedItem.fatGrams}g` : null },
                  { label: "Fiber", val: selectedItem.fiberGrams != null ? `${selectedItem.fiberGrams}g` : null },
                  { label: "Sugar", val: selectedItem.sugarGrams != null ? `${selectedItem.sugarGrams}g` : null },
                  { label: "Na", val: selectedItem.sodiumMilligrams != null ? `${selectedItem.sodiumMilligrams}mg` : null },
                ].map((n) => (
                  <div key={n.label} className="rounded-xl bg-surface p-2">
                    <p className="text-[9px] text-muted-foreground uppercase">{n.label}</p>
                    <p className="mt-0.5 font-semibold text-foreground">{n.val ?? "—"}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Kitchen Compatibility */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border p-3.5 text-xs">
                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Compatible Station &amp; Tools
                </p>
                <p className="mt-1 font-semibold text-foreground">
                  {selectedCaps.stationLabel}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {selectedCaps.tools.map((t) => (
                    <Badge key={t} variant="secondary" className="text-[10px]">
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-border p-3.5 text-xs">
                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Allowed Actions &amp; States
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {selectedCaps.prepActions.map((a) => (
                    <Badge key={a} variant="outline" className="capitalize text-[10px]">
                      {a}
                    </Badge>
                  ))}
                  {selectedCaps.cookMethods.map((m) => (
                    <Badge key={m} variant="warm" className="capitalize text-[10px]">
                      {m}
                    </Badge>
                  ))}
                </div>
                {!selectedCaps.canCut ? (
                  <p className="mt-2 text-[10px] text-muted-foreground">
                    Cutting actions are safely disabled for this ingredient type.
                  </p>
                ) : null}
              </div>
            </div>

            {/* Quantity & Unit Selector */}
            <div className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface-muted/35 p-4">
              <div className="flex-1 min-w-[100px]">
                <label className="text-[11px] font-medium text-foreground">Quantity</label>
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  value={modalQty}
                  onChange={(e) => setModalQty(Math.max(0.1, Number(e.target.value) || 0.1))}
                  className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums"
                />
              </div>
              <div className="flex-1 min-w-[100px]">
                <label className="text-[11px] font-medium text-foreground">Unit</label>
                <select
                  value={modalUnit}
                  onChange={(e) => setModalUnit(e.target.value as MeasurementUnit)}
                  className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-sm"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  addToPantry(selectedItem, modalQty, modalUnit);
                  setSelectedItem(null);
                }}
              >
                Save to Pantry
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  addToPantry(selectedItem, modalQty, modalUnit);
                  sendToKitchen([{ item: selectedItem, quantity: modalQty, unit: modalUnit, addedAt: Date.now() }]);
                }}
              >
                Use in Kitchen →
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Pantry Basket Drawer */}
      {basketOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex justify-end bg-black/55 backdrop-blur-xs"
          onClick={() => setBasketOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-md flex-col border-l border-border bg-surface shadow-[var(--shadow-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-medium text-foreground">
                  My Pantry Basket
                </h2>
                <p className="text-xs text-muted-foreground">
                  {pantry.length} ingredient{pantry.length === 1 ? "" : "s"} staged for cooking
                </p>
              </div>
              <button
                type="button"
                aria-label="Close pantry basket"
                onClick={() => setBasketOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-muted text-foreground cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {pantry.length === 0 ? (
                <div className="py-16 text-center text-sm text-muted-foreground">
                  Your pantry basket is empty. Add fresh produce, grains, spices, or proteins
                  to bring them into the 3D Virtual Kitchen.
                </div>
              ) : (
                pantry.map((entry) => (
                  <div
                    key={entry.item.id}
                    className="rounded-2xl border border-border bg-surface-muted/40 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-7 w-7 shrink-0 rounded-lg border border-black/10"
                          style={{ backgroundColor: entry.item.colorHex }}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {entry.item.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {entry.item.origin} · {formatCurrency(entry.item.pricePerUnitCents)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromPantry(entry.item.id)}
                        className="rounded-lg px-2 py-1 text-[11px] text-muted-foreground hover:bg-primary-soft hover:text-primary cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="any"
                        min="0.1"
                        value={entry.quantity}
                        onChange={(e) =>
                          updatePantryQty(entry.item.id, Number(e.target.value) || 0.1)
                        }
                        className="h-8 w-24 rounded-lg border border-border bg-surface px-2 text-xs tabular-nums"
                      />
                      <select
                        value={entry.unit}
                        onChange={(e) =>
                          updatePantryQty(entry.item.id, entry.quantity, e.target.value as MeasurementUnit)
                        }
                        className="h-8 flex-1 rounded-lg border border-border bg-surface px-2 text-xs"
                      >
                        {UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 border-t border-border bg-surface-muted/35 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Estimated Pantry Value</span>
                <span className="font-display text-lg font-medium text-foreground tabular-nums">
                  {formatCurrency(totalEstimateCents)}
                </span>
              </div>
              <div className="flex gap-2">
                {pantry.length > 0 ? (
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => {
                      setPantry([]);
                      showToast({ title: "Pantry cleared" });
                    }}
                  >
                    Clear
                  </Button>
                ) : null}
                <Button
                  variant="primary"
                  size="md"
                  className="flex-1"
                  disabled={pantry.length === 0}
                  onClick={() => sendToKitchen(pantry)}
                >
                  Bring into Virtual Kitchen →
                </Button>
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
