"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { calculateRecipeNutrition } from "@/lib/nutrition/calculator";
import { formatCurrency } from "@/lib/orders/state-machine";
import type { IngredientDTO, MeasurementUnit, RecipeCategory, RecipeDifficulty } from "@/types/domain";

const UNITS: readonly MeasurementUnit[] = ["g", "kg", "ml", "l", "cup", "tbsp", "tsp", "piece", "oz"];

interface BuilderRow {
  rowId: number;
  ingredientId: string;
  quantity: string;
  unit: MeasurementUnit;
}

export function LiveRecipeBuilder() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [catalog, setCatalog] = useState<IngredientDTO[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<RecipeCategory>("lunch");
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>("easy");
  const [servings, setServings] = useState(2);
  const [prepMinutes, setPrepMinutes] = useState(15);
  const [cookMinutes, setCookMinutes] = useState(15);
  const [rows, setRows] = useState<BuilderRow[]>([]);
  const [nextRowId, setNextRowId] = useState(1);
  const [stepsText, setStepsText] = useState(
    "Prep all fresh ingredients.\nCombine and cook until balanced and warm.\nPlate and serve immediately."
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/ingredients", { cache: "no-store" })
      .then((res) => res.json())
      .then((json: { ok?: boolean; data?: { ingredients: IngredientDTO[] } }) => {
        if (!active || !json.ok || !json.data?.ingredients) return;
        const list = json.data.ingredients;
        setCatalog(list);
        if (list.length >= 2) {
          setRows([
            { rowId: 1, ingredientId: list[0]!.id, quantity: "120", unit: list[0]!.defaultUnit },
            { rowId: 2, ingredientId: list[1]!.id, quantity: "100", unit: list[1]!.defaultUnit },
          ]);
          setNextRowId(3);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const nutrition = useMemo(() => {
    const items = rows
      .map((r) => {
        const ing = catalog.find((i) => i.id === r.ingredientId);
        const qty = Number(r.quantity);
        if (!ing || !Number.isFinite(qty) || qty <= 0) return null;
        return { ingredient: ing, quantity: qty, unit: r.unit };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    return calculateRecipeNutrition(items, servings);
  }, [rows, catalog, servings]);

  const addRow = () => {
    const first = catalog[0];
    if (!first) return;
    setRows((prev) => [
      ...prev,
      { rowId: nextRowId, ingredientId: first.id, quantity: "100", unit: first.defaultUnit },
    ]);
    setNextRowId((n) => n + 1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast({
        title: "Sign in required",
        description: "Sign in to persist your recipe in PostgreSQL.",
      });
      router.push("/login");
      return;
    }

    const validRows = rows.filter((r) => Number(r.quantity) > 0 && r.ingredientId);
    if (validRows.length === 0) {
      showToast({ title: "Add at least one valid ingredient." });
      return;
    }

    const steps = stepsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((instructions, idx) => ({ stepNumber: idx + 1, instructions }));

    setSaving(true);
    try {
      const res = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Custom Recipe",
          description: description.trim() || null,
          category,
          difficulty,
          servings,
          prepMinutes,
          cookMinutes,
          isPublic: false,
          ingredients: validRows.map((r, idx) => ({
            ingredientId: r.ingredientId,
            quantity: r.quantity,
            unit: r.unit,
            displayOrder: idx,
          })),
          steps,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { recipe: { title: string } };
        error?: { message: string };
      };
      if (!res.ok || !json.ok || !json.data?.recipe) {
        showToast({
          title: "Save failed",
          description: json.error?.message ?? "Could not save recipe.",
        });
        return;
      }
      showToast({
        title: "Recipe saved to PostgreSQL!",
        description: json.data.recipe.title,
        tone: "success",
      });
      router.push("/recipes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12 lg:items-start">
      <div className="space-y-6 lg:col-span-8">
        <Card>
          <CardHeader className="border-b border-border/70">
            <CardTitle className="text-xl">1. Recipe Details</CardTitle>
            <CardDescription>
              Recipes are saved to PostgreSQL under your authenticated account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Recipe name (e.g., Warm Herb Chicken Bowl)"
              className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm text-foreground"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description..."
              className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground"
            />
            <div className="grid gap-3 sm:grid-cols-4">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RecipeCategory)}
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm capitalize"
              >
                {(["breakfast", "lunch", "dinner", "snack", "dessert", "beverage"] as const).map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  )
                )}
              </select>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as RecipeDifficulty)}
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm capitalize"
              >
                <option value="easy">Easy</option>
                <option value="moderate">Moderate</option>
                <option value="challenging">Challenging</option>
              </select>
              <input
                type="number"
                min={1}
                max={50}
                value={servings}
                onChange={(e) => setServings(Math.max(1, Number(e.target.value) || 1))}
                placeholder="Servings"
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={prepMinutes}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setPrepMinutes(val);
                  setCookMinutes(val);
                }}
                placeholder="Prep min"
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm tabular-nums"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between border-b border-border/70">
            <div>
              <CardTitle className="text-xl">2. Ingredients &amp; Live Calculation</CardTitle>
              <CardDescription>Select from your seeded PostgreSQL ingredient catalog.</CardDescription>
            </div>
            <Button variant="secondary" size="sm" onClick={addRow}>
              + Add Row
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {rows.map((row) => (
              <div
                key={row.rowId}
                className="grid gap-2.5 rounded-2xl border border-border bg-surface-muted/45 p-3 sm:grid-cols-12 sm:items-center"
              >
                <select
                  value={row.ingredientId}
                  onChange={(e) => {
                    const nextIng = catalog.find((i) => i.id === e.target.value);
                    setRows((prev) =>
                      prev.map((r) =>
                        r.rowId === row.rowId
                          ? {
                              ...r,
                              ingredientId: e.target.value,
                              unit: nextIng?.defaultUnit ?? r.unit,
                            }
                          : r
                      )
                    );
                  }}
                  className="h-10 rounded-xl border border-border bg-surface px-3 text-sm sm:col-span-6"
                >
                  {catalog.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.calories ?? "—"} kcal/100g)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  value={row.quantity}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) =>
                        r.rowId === row.rowId ? { ...r, quantity: e.target.value } : r
                      )
                    )
                  }
                  className="h-10 rounded-xl border border-border bg-surface px-3 text-sm tabular-nums sm:col-span-2"
                />
                <select
                  value={row.unit}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) =>
                        r.rowId === row.rowId
                          ? { ...r, unit: e.target.value as MeasurementUnit }
                          : r
                      )
                    )
                  }
                  className="h-10 rounded-xl border border-border bg-surface px-2.5 text-sm sm:col-span-2"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={rows.length <= 1}
                  onClick={() => setRows((prev) => prev.filter((r) => r.rowId !== row.rowId))}
                  className="sm:col-span-2"
                >
                  Remove
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">3. Preparation Steps</CardTitle>
            <CardDescription>One step per line.</CardDescription>
          </CardHeader>
          <CardContent>
            <textarea
              rows={4}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground"
            />
          </CardContent>
        </Card>
      </div>

      <aside className="lg:sticky lg:top-24 lg:col-span-4">
        <Card className="shadow-[var(--shadow-card)]">
          <CardHeader className="border-b border-border/70">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Calculated Nutrition</CardTitle>
              <Badge variant={nutrition.isComplete ? "secondary" : "warm"}>
                {nutrition.isComplete ? "Live" : "Partial"}
              </Badge>
            </div>
            <CardDescription>Per serving ({servings} servings)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <div className="rounded-2xl bg-primary-soft/75 p-4 text-center">
              <p className="font-display text-3xl font-medium text-foreground tabular-nums">
                {nutrition.perServing.calories ?? "—"} kcal
              </p>
              <p className="mt-1 text-xs font-medium text-secondary tabular-nums">
                Est. price: {formatCurrency(Math.max(699, nutrition.estimatedPriceCents + 350))}
              </p>
            </div>

            <div className="space-y-2 text-sm tabular-nums">
              {[
                { label: "Protein", val: `${nutrition.perServing.proteinGrams ?? "—"} g` },
                { label: "Carbohydrates", val: `${nutrition.perServing.carbsGrams ?? "—"} g` },
                { label: "Fat", val: `${nutrition.perServing.fatGrams ?? "—"} g` },
                { label: "Fiber", val: `${nutrition.perServing.fiberGrams ?? "—"} g` },
                { label: "Sugar", val: `${nutrition.perServing.sugarGrams ?? "—"} g` },
                { label: "Sodium", val: `${nutrition.perServing.sodiumMilligrams ?? "—"} mg` },
              ].map((m) => (
                <div key={m.label} className="flex justify-between rounded-xl bg-surface-muted/55 px-3 py-2">
                  <span className="text-muted-foreground">{m.label}</span>
                  <span className="font-semibold text-foreground">{m.val}</span>
                </div>
              ))}
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={saving} className="w-full">
              {saving ? "Saving to PostgreSQL..." : user ? "Save Recipe" : "Sign in to Save"}
            </Button>
            <Link
              href="/kitchen"
              className={buttonStyles({ variant: "outline", size: "md", className: "w-full" })}
            >
              Build in 3D Virtual Kitchen
            </Link>
          </CardContent>
        </Card>
      </aside>
    </form>
  );
}
