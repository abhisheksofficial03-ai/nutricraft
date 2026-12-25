"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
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
import {
  INGREDIENT_UNITS,
  INITIAL_INGREDIENT_ROWS,
  QUICK_INGREDIENT_SUGGESTIONS,
} from "@/data/placeholders";
import type { IngredientRowDraft } from "@/types/recipe";

export function RecipeBuilder() {
  const { showToast } = useToast();
  const [recipeName, setRecipeName] = useState("");
  const [category, setCategory] = useState("Lunch");
  const [prepMinutes, setPrepMinutes] = useState("25");
  const [servings, setServings] = useState("2");
  const [notes, setNotes] = useState("");
  const [ingredients, setIngredients] = useState<IngredientRowDraft[]>([
    ...INITIAL_INGREDIENT_ROWS,
  ]);
  const [nextRowNumber, setNextRowNumber] = useState(
    INITIAL_INGREDIENT_ROWS.length + 1
  );
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const handleAddIngredient = (prefillName = "") => {
    setIngredients((prev) => [
      ...prev,
      {
        id: `ing-${nextRowNumber}`,
        name: prefillName,
        quantity: prefillName ? "100" : "",
        unit: "g",
      },
    ]);
    setNextRowNumber((prev) => prev + 1);
    setFeedbackMessage(null);
  };

  const handleRemoveIngredient = (id: string) => {
    setIngredients((prev) =>
      prev.length > 1 ? prev.filter((row) => row.id !== id) : prev
    );
    setFeedbackMessage(null);
  };

  const handleIngredientChange = (
    id: string,
    field: keyof Omit<IngredientRowDraft, "id">,
    value: string
  ) => {
    setIngredients((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
    setFeedbackMessage(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const label = recipeName.trim() || "Untitled recipe";
    const message = `"${label}" passed UI preview validation. No database is connected yet, so nothing was persisted.`;
    setFeedbackMessage(message);
    showToast({
      title: "Draft preview ready",
      description: message,
      tone: "success",
    });
  };

  const filledIngredientsCount = ingredients.filter((row) =>
    row.name.trim()
  ).length;

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-6 lg:grid-cols-12 lg:items-start"
    >
      <div className="space-y-6 lg:col-span-8">
        <Card className="nc-animate-in">
          <CardHeader className="border-b border-border/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <CardTitle className="text-xl">1. Recipe Details</CardTitle>
                <CardDescription>
                  Give your dish a memorable title, meal slot, and serving yield.
                </CardDescription>
              </div>
              <Badge variant="warm">Draft Mode</Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-5 pt-6">
            <div className="space-y-1.5">
              <label
                htmlFor="recipe-name"
                className="block text-sm font-medium text-foreground"
              >
                Recipe Name
              </label>
              <input
                id="recipe-name"
                name="recipeName"
                type="text"
                value={recipeName}
                onChange={(event) => {
                  setRecipeName(event.target.value);
                  setFeedbackMessage(null);
                }}
                placeholder="e.g., Warm Harvest Farro & Roasted Squash Bowl"
                className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="recipe-category"
                  className="block text-sm font-medium text-foreground"
                >
                  Meal Category
                </label>
                <select
                  id="recipe-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="h-11 w-full rounded-2xl border border-border bg-background px-3.5 py-2 text-sm leading-5 text-foreground transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snack">Snack</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="recipe-prep"
                  className="block text-sm font-medium text-foreground"
                >
                  Prep Time (min)
                </label>
                <input
                  id="recipe-prep"
                  type="number"
                  min={1}
                  max={480}
                  value={prepMinutes}
                  onChange={(event) => setPrepMinutes(event.target.value)}
                  className="h-11 w-full rounded-2xl border border-border bg-background px-3.5 text-sm text-foreground tabular-nums transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="recipe-servings"
                  className="block text-sm font-medium text-foreground"
                >
                  Servings
                </label>
                <input
                  id="recipe-servings"
                  type="number"
                  min={1}
                  max={50}
                  value={servings}
                  onChange={(event) => setServings(event.target.value)}
                  className="h-11 w-full rounded-2xl border border-border bg-background px-3.5 text-sm text-foreground tabular-nums transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="recipe-notes"
                className="block text-sm font-medium text-foreground"
              >
                Culinary Notes
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                  (Optional)
                </span>
              </label>
              <textarea
                id="recipe-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Note seasoning balance, roasting cues, or substitution ideas..."
                className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="nc-animate-in nc-stagger-1">
          <CardHeader className="flex-col items-start justify-between gap-4 border-b border-border/70 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <CardTitle className="text-xl">2. Ingredients &amp; Measures</CardTitle>
              <CardDescription>
                Add each ingredient with precise quantity and unit measurements.
              </CardDescription>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleAddIngredient()}
            >
              + Add Row
            </Button>
          </CardHeader>

          <CardContent className="space-y-5 pt-6">
            {/* Quick-add pantry suggestions */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Quick add:
              </span>
              {QUICK_INGREDIENT_SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleAddIngredient(item)}
                  className="rounded-full border border-border bg-surface-muted/70 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-secondary/40 hover:bg-secondary-soft hover:text-secondary cursor-pointer"
                >
                  + {item}
                </button>
              ))}
            </div>

            <div className="hidden grid-cols-12 gap-3 px-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase sm:grid">
              <span className="col-span-5">Ingredient</span>
              <span className="col-span-2">Qty</span>
              <span className="col-span-3">Unit</span>
              <span className="col-span-2 text-right">Action</span>
            </div>

            <div className="space-y-3">
              {ingredients.map((row, index) => (
                <div
                  key={row.id}
                  className="grid grid-cols-1 gap-2.5 rounded-2xl border border-border bg-surface-muted/45 p-3.5 transition-colors hover:border-border-strong sm:grid-cols-12 sm:items-center sm:p-2.5"
                >
                  <div className="sm:col-span-5">
                    <label
                      htmlFor={`${row.id}-name`}
                      className="mb-1 block text-xs font-medium text-muted-foreground sm:sr-only"
                    >
                      Ingredient {index + 1}
                    </label>
                    <input
                      id={`${row.id}-name`}
                      type="text"
                      value={row.name}
                      onChange={(event) =>
                        handleIngredientChange(row.id, "name", event.target.value)
                      }
                      placeholder={`Ingredient ${index + 1}`}
                      className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:contents">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`${row.id}-qty`}
                        className="mb-1 block text-xs font-medium text-muted-foreground sm:sr-only"
                      >
                        Quantity
                      </label>
                      <input
                        id={`${row.id}-qty`}
                        type="number"
                        step="any"
                        min="0"
                        value={row.quantity}
                        onChange={(event) =>
                          handleIngredientChange(
                            row.id,
                            "quantity",
                            event.target.value
                          )
                        }
                        placeholder="0"
                        className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-foreground tabular-nums placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`${row.id}-unit`}
                        className="mb-1 block text-xs font-medium text-muted-foreground sm:sr-only"
                      >
                        Unit
                      </label>
                      <select
                        id={`${row.id}-unit`}
                        value={row.unit}
                        onChange={(event) =>
                          handleIngredientChange(row.id, "unit", event.target.value)
                        }
                        className="h-10 w-full rounded-xl border border-border bg-surface px-2.5 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                      >
                        {INGREDIENT_UNITS.map((unit) => (
                          <option key={unit} value={unit}>
                            {unit}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end sm:col-span-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={ingredients.length <= 1}
                      aria-label={`Remove ingredient ${index + 1}`}
                      onClick={() => handleRemoveIngredient(row.id)}
                      className="text-xs text-muted-foreground hover:bg-primary-soft hover:text-primary"
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sticky Live Preview Sidebar */}
      <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
        <Card className="nc-animate-in nc-stagger-2 overflow-hidden shadow-[var(--shadow-card)]">
          <div className="border-b border-border bg-surface-muted/60 px-6 py-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                Live Draft Summary
              </p>
              <Badge variant="outline">UI Preview</Badge>
            </div>
            <h2 className="mt-1.5 font-display text-xl font-medium tracking-tight text-foreground">
              {recipeName.trim() || "Untitled Recipe"}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {category} · {prepMinutes || "—"} min · {servings || "—"} servings
            </p>
          </div>

          <CardContent className="space-y-5 pt-5">
            <div className="rounded-2xl bg-primary-soft/70 p-4 text-center">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
                Estimated Energy
              </p>
              <p className="mt-1 font-display text-3xl font-medium tracking-tight text-foreground tabular-nums">
                — kcal
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Automatic calculations arrive with backend nutrition lookup.
              </p>
            </div>

            <div className="space-y-2.5">
              {[
                { label: "Protein", color: "bg-macro-protein", value: "— g" },
                { label: "Carbohydrates", color: "bg-macro-carbs", value: "— g" },
                { label: "Healthy Fats", color: "bg-macro-fat", value: "— g" },
                { label: "Dietary Fiber", color: "bg-macro-fiber", value: "— g" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-xl bg-surface-muted/55 px-3.5 py-2.5 text-sm"
                >
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${item.color}`}
                    />
                    {item.label}
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3.5 text-xs text-muted-foreground">
              <span>Ingredients populated</span>
              <span className="font-semibold text-foreground tabular-nums">
                {filledIngredientsCount} / {ingredients.length}
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              <Button type="submit" variant="primary" size="lg" className="w-full">
                Save Recipe Draft
              </Button>
              <Link
                href="/recipes"
                className={buttonStyles({
                  variant: "outline",
                  size: "md",
                  className: "w-full",
                })}
              >
                Cancel
              </Link>
            </div>

            {feedbackMessage ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl border border-secondary/30 bg-secondary-soft px-3.5 py-3 text-xs leading-relaxed text-secondary"
              >
                {feedbackMessage}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </aside>
    </form>
  );
}
