"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { calculateRecipeNutrition } from "@/lib/nutrition/calculator";
import type {
  IngredientDTO,
  MeasurementUnit,
  RecipeCategory,
  RecipeDTO,
  RecipeDifficulty,
} from "@/types/domain";

const UNITS: readonly MeasurementUnit[] = ["g", "kg", "ml", "l", "cup", "tbsp", "tsp", "piece", "oz"];
const CATEGORIES: readonly RecipeCategory[] = ["breakfast", "lunch", "dinner", "snack", "dessert", "beverage"];
const DIFFICULTIES: readonly RecipeDifficulty[] = ["easy", "moderate", "challenging"];

interface EditableIngredientRow {
  localKey: string;
  ingredientId: string;
  quantity: number;
  unit: MeasurementUnit;
  preparationNote: string;
}

interface EditableStepRow {
  localKey: string;
  instructions: string;
  durationMinutes: number | "";
}

export function EditRecipeModal({
  recipe,
  onClose,
  onSaved,
}: {
  recipe: RecipeDTO;
  onClose: () => void;
  onSaved: (updated: RecipeDTO) => void;
}) {
  const { showToast } = useToast();
  const [catalog, setCatalog] = useState<IngredientDTO[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [title, setTitle] = useState(recipe.title);
  const [description, setDescription] = useState(recipe.description ?? "");
  const [category, setCategory] = useState<RecipeCategory>(recipe.category);
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>(recipe.difficulty);
  const [servings, setServings] = useState(recipe.servings);
  const [prepMinutes, setPrepMinutes] = useState(recipe.prepMinutes);
  const [cookMinutes, setCookMinutes] = useState(recipe.cookMinutes ?? 0);
  const [ingredients, setIngredients] = useState<EditableIngredientRow[]>(() =>
    recipe.ingredients.map((ri, idx) => ({
      localKey: `ing-${idx}-${ri.id}`,
      ingredientId: ri.ingredientId,
      quantity: ri.quantity,
      unit: ri.unit,
      preparationNote: ri.preparationNote ?? "",
    }))
  );
  const [steps, setSteps] = useState<EditableStepRow[]>(() =>
    recipe.steps.map((s, idx) => ({
      localKey: `step-${idx}-${s.id}`,
      instructions: s.instructions,
      durationMinutes: s.durationMinutes ?? "",
    }))
  );

  const [addIngId, setAddIngId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/ingredients", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; data?: { ingredients: IngredientDTO[] } } | null) => {
        if (!active) return;
        if (json?.ok && json.data?.ingredients) {
          setCatalog(json.data.ingredients);
          if (json.data.ingredients.length > 0) {
            setAddIngId(json.data.ingredients[0]!.id);
          }
        }
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const catalogById = useMemo(() => {
    const map = new Map<string, IngredientDTO>();
    for (const c of catalog) map.set(c.id, c);
    for (const ri of recipe.ingredients) {
      if (!map.has(ri.ingredientId)) map.set(ri.ingredientId, ri.ingredient);
    }
    return map;
  }, [catalog, recipe.ingredients]);

  const liveNutrition = useMemo(() => {
    const entries = ingredients
      .map((row) => {
        const ing = catalogById.get(row.ingredientId);
        if (!ing) return null;
        return { ingredient: ing, quantity: row.quantity, unit: row.unit };
      })
      .filter((x): x is { ingredient: IngredientDTO; quantity: number; unit: MeasurementUnit } => Boolean(x));

    return calculateRecipeNutrition(entries, Math.max(1, servings));
  }, [ingredients, catalogById, servings]);

  const handleAddIngredient = () => {
    const ing = catalogById.get(addIngId);
    if (!ing) return;
    setIngredients((prev) => [
      ...prev,
      {
        localKey: `ing-new-${Date.now()}`,
        ingredientId: ing.id,
        quantity: ing.defaultUnit === "piece" || ing.defaultUnit === "tbsp" || ing.defaultUnit === "tsp" ? 1 : 100,
        unit: ing.defaultUnit,
        preparationNote: "",
      },
    ]);
  };

  const handleAddStep = () => {
    setSteps((prev) => [
      ...prev,
      { localKey: `step-new-${Date.now()}`, instructions: "", durationMinutes: "" },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      showToast({ title: "Title too short", description: "Enter at least 2 characters." });
      return;
    }
    if (ingredients.length === 0) {
      showToast({ title: "Add ingredients", description: "A recipe needs at least one ingredient." });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/recipes/${recipe.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          category,
          difficulty,
          servings: Math.max(1, servings),
          prepMinutes: Math.max(0, prepMinutes),
          cookMinutes: cookMinutes > 0 ? cookMinutes : null,
          ingredients: ingredients.map((row, idx) => ({
            ingredientId: row.ingredientId,
            quantity: String(Math.max(0.01, row.quantity)),
            unit: row.unit,
            displayOrder: idx,
            preparationNote: row.preparationNote.trim() || null,
          })),
          steps: steps
            .filter((s) => s.instructions.trim().length > 0)
            .map((s, idx) => ({
              stepNumber: idx + 1,
              instructions: s.instructions.trim(),
              durationMinutes:
                s.durationMinutes !== "" && Number(s.durationMinutes) > 0
                  ? Math.round(Number(s.durationMinutes))
                  : null,
            })),
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { recipe: RecipeDTO };
        error?: { message: string };
      };
      if (!res.ok || !json.ok || !json.data?.recipe) {
        showToast({
          title: "Update failed",
          description: json.error?.message ?? "Could not save recipe changes.",
        });
        return;
      }
      showToast({
        title: "Recipe updated!",
        description: `"${json.data.recipe.title}" saved with recalculated nutrition.`,
        tone: "success",
      });
      onSaved(json.data.recipe);
    } catch {
      showToast({ title: "Network error", description: "Could not reach PATCH /api/recipes." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit recipe"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        className="nc-modal-in flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-elevated)]"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <Badge variant="primary" className="text-[10px]">
              Recipe Editor · PATCH /api/recipes
            </Badge>
            <h2 className="mt-1 font-display text-2xl font-medium text-foreground">
              Edit Recipe
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close editor"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-muted text-foreground cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Core Metadata */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-foreground">Recipe Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-foreground">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-foreground">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RecipeCategory)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm capitalize"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-foreground">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as RecipeDifficulty)}
                className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm capitalize"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <div>
                <label className="text-xs font-medium text-foreground">Servings</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={servings}
                  onChange={(e) => setServings(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground">Prep (min)</label>
                <input
                  type="number"
                  min={0}
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground">Cook (min)</label>
                <input
                  type="number"
                  min={0}
                  value={cookMinutes}
                  onChange={(e) => setCookMinutes(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Live Nutrition Recalculation Banner */}
          <div className="rounded-2xl border border-secondary/30 bg-secondary-soft/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-secondary uppercase tracking-wider">
                Live Recalculated Nutrition / Serving
              </p>
              <Badge variant={liveNutrition.isComplete ? "secondary" : "warm"} className="text-[10px]">
                {liveNutrition.isComplete ? "Complete" : "Partial"}
              </Badge>
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-2 text-center text-xs tabular-nums">
              <div className="rounded-xl bg-surface p-2">
                <p className="text-[10px] text-muted-foreground">Calories</p>
                <p className="font-display text-lg font-medium text-foreground">
                  {liveNutrition.perServing.calories ?? "—"}
                </p>
              </div>
              <div className="rounded-xl bg-surface p-2">
                <p className="text-[10px] text-secondary">Protein</p>
                <p className="font-display text-lg font-medium text-secondary">
                  {liveNutrition.perServing.proteinGrams ?? "—"}g
                </p>
              </div>
              <div className="rounded-xl bg-surface p-2">
                <p className="text-[10px] text-accent-warm">Carbs</p>
                <p className="font-display text-lg font-medium text-foreground">
                  {liveNutrition.perServing.carbsGrams ?? "—"}g
                </p>
              </div>
              <div className="rounded-xl bg-surface p-2">
                <p className="text-[10px] text-primary">Fat</p>
                <p className="font-display text-lg font-medium text-primary">
                  {liveNutrition.perServing.fatGrams ?? "—"}g
                </p>
              </div>
            </div>
          </div>

          {/* Ingredients List */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Ingredients ({ingredients.length})
            </p>
            <div className="space-y-2">
              {ingredients.map((row) => {
                const ing = catalogById.get(row.ingredientId);
                return (
                  <div
                    key={row.localKey}
                    className="grid gap-2 rounded-2xl border border-border bg-surface-muted/40 p-2.5 sm:grid-cols-12 sm:items-center"
                  >
                    <div className="truncate text-xs font-semibold text-foreground sm:col-span-4">
                      {ing?.name ?? "Ingredient"}
                    </div>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      value={row.quantity}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((x) =>
                            x.localKey === row.localKey
                              ? { ...x, quantity: Math.max(0.01, Number(e.target.value) || 0.01) }
                              : x
                          )
                        )
                      }
                      className="h-8 rounded-lg border border-border bg-background px-2 text-xs tabular-nums sm:col-span-2"
                    />
                    <select
                      value={row.unit}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((x) =>
                            x.localKey === row.localKey
                              ? { ...x, unit: e.target.value as MeasurementUnit }
                              : x
                          )
                        )
                      }
                      className="h-8 rounded-lg border border-border bg-background px-2 text-xs sm:col-span-2"
                    >
                      {UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Prep note..."
                      value={row.preparationNote}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((x) =>
                            x.localKey === row.localKey
                              ? { ...x, preparationNote: e.target.value }
                              : x
                          )
                        )
                      }
                      className="h-8 rounded-lg border border-border bg-background px-2 text-xs sm:col-span-3"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setIngredients((prev) => prev.filter((x) => x.localKey !== row.localKey))
                      }
                      className="rounded-lg px-2 py-1 text-xs text-primary hover:bg-primary-soft sm:col-span-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>

            {!loadingCatalog && catalog.length > 0 ? (
              <div className="flex gap-2">
                <select
                  value={addIngId}
                  onChange={(e) => setAddIngId(e.target.value)}
                  className="h-9 flex-1 rounded-xl border border-border bg-background px-3 text-xs"
                >
                  {catalog.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.category})
                    </option>
                  ))}
                </select>
                <Button type="button" variant="outline" size="sm" onClick={handleAddIngredient}>
                  + Add Ingredient
                </Button>
              </div>
            ) : null}
          </div>

          {/* Steps Editor */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Preparation Steps ({steps.length})
              </p>
              <Button type="button" variant="outline" size="sm" onClick={handleAddStep}>
                + Add Step
              </Button>
            </div>
            <div className="space-y-2">
              {steps.map((s, idx) => (
                <div
                  key={s.localKey}
                  className="flex flex-col gap-2 rounded-2xl border border-border bg-surface-muted/40 p-2.5 sm:flex-row sm:items-start"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                    {idx + 1}
                  </span>
                  <textarea
                    rows={2}
                    placeholder="Describe this step..."
                    value={s.instructions}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((x) =>
                          x.localKey === s.localKey ? { ...x, instructions: e.target.value } : x
                        )
                      )
                    }
                    className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="min"
                    value={s.durationMinutes}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((x) =>
                          x.localKey === s.localKey
                            ? { ...x, durationMinutes: e.target.value === "" ? "" : Number(e.target.value) }
                            : x
                        )
                      )
                    }
                    className="h-8 w-16 rounded-lg border border-border bg-background px-2 text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setSteps((prev) => prev.filter((x) => x.localKey !== s.localKey))}
                    className="rounded-lg px-2 py-1 text-xs text-primary hover:bg-primary-soft cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-muted/35 px-6 py-4">
          <Button type="button" variant="outline" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" disabled={saving}>
            {saving ? "Saving Changes..." : "Save Recipe Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
