"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
import { PageHeader } from "@/components/ui/page-header";
import { HERO_MEDIA, PLACEHOLDER_MICRONUTRIENTS } from "@/data/placeholders";
import type { IngredientDTO, RecipeDTO } from "@/types/domain";
import type { NutritionMetric } from "@/types/recipe";

export function LiveNutritionStudio() {
  const [recipes, setRecipes] = useState<RecipeDTO[]>([]);
  const [ingredients, setIngredients] = useState<IngredientDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/recipes", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/ingredients", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(
        ([recJson, ingJson]: [
          { ok?: boolean; data?: { recipes: RecipeDTO[] } } | null,
          { ok?: boolean; data?: { ingredients: IngredientDTO[] } } | null,
        ]) => {
          if (!active) return;
          if (recJson?.ok && recJson.data?.recipes) setRecipes(recJson.data.recipes);
          if (ingJson?.ok && ingJson.data?.ingredients) setIngredients(ingJson.data.ingredients);
        }
      )
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => {
    const avgOf = (fn: (r: RecipeDTO) => number | null): number | null => {
      const vals = recipes.map(fn).filter((v): v is number => v != null);
      if (vals.length === 0) return null;
      return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
    };
    const protein = avgOf((r) => r.nutrition.perServing.proteinGrams) ?? 0;
    const carbs = avgOf((r) => r.nutrition.perServing.carbsGrams) ?? 0;
    const fat = avgOf((r) => r.nutrition.perServing.fatGrams) ?? 0;
    const macroTotal = protein * 4 + carbs * 4 + fat * 9;

    return {
      avgCalories: avgOf((r) => r.nutrition.perServing.calories),
      avgProtein: avgOf((r) => r.nutrition.perServing.proteinGrams),
      avgCarbs: avgOf((r) => r.nutrition.perServing.carbsGrams),
      avgFat: avgOf((r) => r.nutrition.perServing.fatGrams),
      avgFiber: avgOf((r) => r.nutrition.perServing.fiberGrams),
      avgSodium: avgOf((r) => r.nutrition.perServing.sodiumMilligrams),
      proteinShare: macroTotal > 0 ? Math.round(((protein * 4) / macroTotal) * 100) : 0,
      carbsShare: macroTotal > 0 ? Math.round(((carbs * 4) / macroTotal) * 100) : 0,
      fatShare: macroTotal > 0 ? Math.round(((fat * 9) / macroTotal) * 100) : 0,
    };
  }, [recipes]);

  const metrics: NutritionMetric[] = [
    {
      id: "energy",
      label: "Avg Energy / Serving",
      value: loading ? "…" : summary.avgCalories != null ? `${Math.round(summary.avgCalories)} kcal` : "—",
      target: `Across ${recipes.length} DB recipes`,
      detail: "Calculated deterministically from stored ingredient densities.",
      percent: summary.avgCalories != null ? Math.min(100, Math.round((summary.avgCalories / 700) * 100)) : 0,
      accent: "primary",
    },
    {
      id: "protein",
      label: "Avg Protein",
      value: loading ? "…" : summary.avgProtein != null ? `${summary.avgProtein} g` : "—",
      target: `${summary.proteinShare}% of macro kcal`,
      detail: "Derived from protein-per-100g reference values.",
      percent: summary.proteinShare,
      accent: "secondary",
    },
    {
      id: "fiber",
      label: "Avg Fiber",
      value: loading ? "…" : summary.avgFiber != null ? `${summary.avgFiber} g` : "—",
      target: "Per serving average",
      detail: "Preserves unknown values as null instead of fabricating zero.",
      percent: summary.avgFiber != null ? Math.min(100, Math.round((summary.avgFiber / 14) * 100)) : 0,
      accent: "fiber",
    },
    {
      id: "catalog",
      label: "Catalog Ingredients",
      value: loading ? "…" : `${ingredients.length}`,
      target: "PostgreSQL persisted",
      detail: "Each ingredient keeps source & verification metadata.",
      percent: Math.min(100, Math.round((ingredients.length / 80) * 100)),
      accent: "warm",
    },
  ];

  const chartBars = recipes.slice(0, 7);
  const maxCal = Math.max(
    1,
    ...chartBars.map((r) => r.nutrition.perServing.calories ?? 0)
  );

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Nutrition Studio"
        title="Live Recipe Nutrition at a Glance"
        description="Deterministic macro and energy aggregates computed straight from your PostgreSQL recipes and ingredients. Unknown nutrient fields remain unmarked rather than fabricated."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/supermarket" className={buttonStyles({ variant: "outline", size: "md" })}>
              Explore Ingredients
            </Link>
            <Link href="/kitchen" className={buttonStyles({ variant: "primary", size: "md" })}>
              Build in 3D Kitchen
            </Link>
          </div>
        }
      />

      {/* Live Overview Rings */}
      <section aria-labelledby="nutrition-overview-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="nutrition-overview-heading"
            className="font-display text-2xl font-medium tracking-tight text-foreground"
          >
            Database Nutrition Aggregates
          </h2>
          <Badge variant="secondary">Live PostgreSQL · Deterministic Engine</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric) => (
            <NutritionStatCard key={metric.id} metric={metric} />
          ))}
        </div>
      </section>

      {/* Macro Breakdown + Recipe Calorie Comparison Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-xl">Macronutrient Calorie Split</CardTitle>
              <Badge variant="outline">Avg across {recipes.length} recipes</Badge>
            </div>
            <CardDescription>
              Proportional energy contribution from protein (4 kcal/g), carbs (4 kcal/g), and fat (9 kcal/g).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex h-4 w-full overflow-hidden rounded-full bg-surface-muted">
                <div className="nc-bar-fill bg-secondary" style={{ width: `${summary.proteinShare}%` }} />
                <div className="nc-bar-fill bg-accent-warm" style={{ width: `${summary.carbsShare}%` }} />
                <div className="nc-bar-fill bg-primary" style={{ width: `${summary.fatShare}%` }} />
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                <span>Protein: {summary.proteinShare}%</span>
                <span>Carbs: {summary.carbsShare}%</span>
                <span>Fat: {summary.fatShare}%</span>
              </div>
            </div>

            <div className="space-y-3">
              {[
                { label: "Protein", val: summary.avgProtein, share: summary.proteinShare, bar: "bg-secondary" },
                { label: "Carbohydrates", val: summary.avgCarbs, share: summary.carbsShare, bar: "bg-accent-warm" },
                { label: "Fat", val: summary.avgFat, share: summary.fatShare, bar: "bg-primary" },
              ].map((m) => (
                <div key={m.label} className="space-y-1.5 rounded-2xl bg-surface-muted/55 p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-foreground">{m.label}</span>
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      {m.val != null ? `${m.val} g / serving` : "—"} · {m.share}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface">
                    <div className={`nc-bar-fill h-full rounded-full ${m.bar}`} style={{ width: `${m.share}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col lg:col-span-6">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-xl">Calories by Recipe</CardTitle>
              <Badge variant="outline">Per Serving</Badge>
            </div>
            <CardDescription>
              Direct bar comparison across saved recipes in PostgreSQL.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-5">
            {chartBars.length === 0 ? (
              <div className="flex h-52 items-center justify-center rounded-3xl border border-dashed border-border text-sm text-muted-foreground">
                Save recipes to visualize energy comparison.
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-end rounded-3xl border border-border bg-surface-muted/40 p-5 sm:p-6">
                <div className="flex h-52 items-end justify-between gap-3 border-b border-border pb-3">
                  {chartBars.map((r, idx) => {
                    const cal = r.nutrition.perServing.calories ?? 0;
                    const pct = Math.max(8, Math.round((cal / maxCal) * 100));
                    const accent =
                      idx % 3 === 0 ? "bg-secondary/85" : idx % 3 === 1 ? "bg-primary/85" : "bg-accent-warm/85";
                    return (
                      <div key={r.id} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <span className="text-[10px] font-semibold text-foreground tabular-nums">
                          {cal > 0 ? cal : "—"}
                        </span>
                        <div
                          className={`nc-col-fill w-full max-w-12 rounded-t-xl ${accent}`}
                          style={{ height: `${pct}%` }}
                          title={`${r.title}: ${cal} kcal`}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex items-start justify-between gap-2 text-center text-[10px] font-medium text-muted-foreground">
                  {chartBars.map((r) => (
                    <span key={r.id} className="flex-1 truncate">
                      {r.title.split(" ").slice(0, 2).join(" ")}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Live per-serving energy from PostgreSQL recipes.</span>
              <span className="font-medium text-secondary">
                Avg Sodium: {summary.avgSodium != null ? `${Math.round(summary.avgSodium)} mg` : "—"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Whole-Food Micronutrient Reference Spotlight */}
      <section aria-labelledby="micronutrients-heading" className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="relative overflow-hidden rounded-[2rem] border border-border bg-surface-muted shadow-[var(--shadow-card)] lg:col-span-5">
          <div className="relative h-full min-h-[260px] w-full">
            <Image
              src={HERO_MEDIA.nutritionHarvest}
              alt={HERO_MEDIA.nutritionHarvestAlt}
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
            />
            <div className="absolute right-6 bottom-6 left-6 text-white">
              <Badge variant="glass">Micronutrient Guide</Badge>
              <h2
                id="micronutrients-heading"
                className="mt-2 font-display text-2xl font-medium tracking-tight"
              >
                Whole-food sources behind every dish.
              </h2>
              <p className="mt-1 text-sm text-white/85">
                Reference guide cards remain clearly labeled until micronutrient columns
                are added to the PostgreSQL schema.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {PLACEHOLDER_MICRONUTRIENTS.map((item) => (
            <Card key={item.id} className="hover:border-border-strong">
              <CardContent className="space-y-2 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">{item.name}</h3>
                  <span className="text-xs font-medium text-muted-foreground">{item.dailyValue}</span>
                </div>
                <p className="font-display text-xl font-medium text-foreground tabular-nums">
                  {item.amount}
                </p>
                <p className="text-xs text-muted-foreground">Common sources: {item.sourceHint}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
