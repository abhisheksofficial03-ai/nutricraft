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
import { INGREDIENT_UNITS, INITIAL_INGREDIENT_ROWS } from "@/data/placeholders";
import type { IngredientRowDraft } from "@/types/recipe";

export function RecipeBuilder() {
  const [recipeName, setRecipeName] = useState("");
  const [servings, setServings] = useState("2");
  const [notes, setNotes] = useState("");
  const [ingredients, setIngredients] = useState<IngredientRowDraft[]>([
    ...INITIAL_INGREDIENT_ROWS,
  ]);
  const [nextRowNumber, setNextRowNumber] = useState(INITIAL_INGREDIENT_ROWS.length + 1);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const handleAddIngredient = () => {
    setIngredients((prev) => [
      ...prev,
      { id: `ing-${nextRowNumber}`, name: "", quantity: "", unit: "g" },
    ]);
    setNextRowNumber((prev) => prev + 1);
    setFeedbackMessage(null);
  };

  const handleRemoveIngredient = (id: string) => {
    setIngredients((prev) => (prev.length > 1 ? prev.filter((row) => row.id !== id) : prev));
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
    setFeedbackMessage(
      `UI preview only: "${label}" was not persisted because no backend or database is connected yet.`
    );
  };

  const filledIngredientsCount = ingredients.filter((row) => row.name.trim()).length;

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-6 lg:grid-cols-3 lg:items-start"
    >
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Recipe Details</CardTitle>
            <CardDescription>
              Define the core identity and serving count for your custom recipe.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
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
                  placeholder="e.g., Mediterranean Chickpea Bowl"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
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
                  name="servings"
                  type="number"
                  min={1}
                  max={50}
                  value={servings}
                  onChange={(event) => setServings(event.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground tabular-nums focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="recipe-notes"
                className="block text-sm font-medium text-foreground"
              >
                Preparation Notes
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                  (Optional)
                </span>
              </label>
              <textarea
                id="recipe-notes"
                name="notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Add dietary goals, prep method, or flavor adjustments..."
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle>Ingredients</CardTitle>
              <CardDescription>
                Add ingredients along with quantity and measurement unit.
              </CardDescription>
            </div>
            <Button variant="secondary" size="sm" onClick={handleAddIngredient}>
              Add Ingredient
            </Button>
          </CardHeader>

          <CardContent className="space-y-3">
            <div className="hidden grid-cols-12 gap-3 px-1 text-xs font-medium text-muted-foreground sm:grid">
              <span className="col-span-5">Ingredient</span>
              <span className="col-span-2">Quantity</span>
              <span className="col-span-3">Unit</span>
              <span className="col-span-2 text-right">Action</span>
            </div>

            <div className="space-y-3">
              {ingredients.map((row, index) => (
                <div
                  key={row.id}
                  className="grid grid-cols-1 gap-2.5 rounded-xl border border-border bg-surface-muted/50 p-3 sm:grid-cols-12 sm:items-center sm:border-0 sm:bg-transparent sm:p-0"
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
                      placeholder={`Ingredient ${index + 1} (e.g., Rolled oats)`}
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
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
                          handleIngredientChange(row.id, "quantity", event.target.value)
                        }
                        placeholder="0"
                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground tabular-nums placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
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
                        className="h-10 w-full rounded-lg border border-border bg-background px-2.5 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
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
                      className="h-9 px-2.5 text-muted-foreground hover:text-foreground"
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

      <aside className="space-y-4 lg:sticky lg:top-24">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Nutrition Summary</CardTitle>
              <Badge variant="muted">Placeholder</Badge>
            </div>
            <CardDescription>
              Automatic per-serving calculations will appear here in a future
              milestone.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl bg-surface-muted p-4 text-center">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Estimated Energy
              </p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                — kcal
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                per serving ({servings || "—"} total)
              </p>
            </div>

            <dl className="divide-y divide-border text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-muted-foreground">Protein</dt>
                <dd className="font-medium text-foreground tabular-nums">— g</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-muted-foreground">Carbohydrates</dt>
                <dd className="font-medium text-foreground tabular-nums">— g</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-muted-foreground">Fat</dt>
                <dd className="font-medium text-foreground tabular-nums">— g</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-muted-foreground">Fiber</dt>
                <dd className="font-medium text-foreground tabular-nums">— g</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-muted-foreground">Named Ingredients</dt>
                <dd className="font-medium text-foreground tabular-nums">
                  {filledIngredientsCount} / {ingredients.length}
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-2 pt-2">
              <Button type="submit" variant="primary" size="lg" className="w-full">
                Save Recipe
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
              <p
                role="status"
                aria-live="polite"
                className="rounded-lg border border-primary/25 bg-primary-soft px-3 py-2.5 text-xs leading-relaxed text-primary"
              >
                {feedbackMessage}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </aside>
    </form>
  );
}
