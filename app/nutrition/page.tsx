import type { Metadata } from "next";
import Link from "next/link";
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
import {
  NUTRITION_OVERVIEW_METRICS,
  PLACEHOLDER_MACROS,
  PLACEHOLDER_MICRONUTRIENTS,
} from "@/data/placeholders";

export const metadata: Metadata = {
  title: "Nutrition",
  description: "Overview of nutrition metrics, macronutrients, micronutrients, and trend placeholders.",
};

const PLACEHOLDER_WEEK_BARS = [
  { day: "Mon", heightPercent: 58 },
  { day: "Tue", heightPercent: 72 },
  { day: "Wed", heightPercent: 64 },
  { day: "Thu", heightPercent: 80 },
  { day: "Fri", heightPercent: 66 },
  { day: "Sat", heightPercent: 74 },
  { day: "Sun", heightPercent: 62 },
] as const;

export default function NutritionPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Dietary Insights"
        title="Nutrition"
        description="Structured overview for daily metrics, macronutrient balance, micronutrient tracking, and upcoming charts. All values shown are static placeholders."
        actions={
          <Link
            href="/recipes/create"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            Create Recipe
          </Link>
        }
      />

      <section aria-labelledby="nutrition-overview-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="nutrition-overview-heading"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Overview Metrics
          </h2>
          <Badge variant="muted">No Live Calculations</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NUTRITION_OVERVIEW_METRICS.map((metric) => (
            <NutritionStatCard key={metric.id} metric={metric} />
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Macronutrient Breakdown</CardTitle>
              <Badge variant="outline">Placeholder</Badge>
            </div>
            <CardDescription>
              Reserved section for daily protein, carbohydrate, and fat ratios.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div
              aria-hidden="true"
              className="flex h-3 w-full overflow-hidden rounded-full bg-surface-muted"
            >
              {PLACEHOLDER_MACROS.map((macro) => (
                <div
                  key={macro.id}
                  className={macro.barClassName}
                  style={{ width: `${macro.sharePercent}%` }}
                />
              ))}
            </div>

            <div className="space-y-4">
              {PLACEHOLDER_MACROS.map((macro) => (
                <div key={macro.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">
                      {macro.label}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {macro.grams} · {macro.targetGrams}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                  >
                    <div
                      className={`h-full rounded-full ${macro.barClassName} opacity-75`}
                      style={{ width: `${macro.sharePercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Weekly Nutrition Trend</CardTitle>
              <Badge variant="outline">Chart Placeholder</Badge>
            </div>
            <CardDescription>
              Container reserved for interactive energy and macro trend charts.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-end">
            <div className="rounded-xl border border-dashed border-border bg-surface-muted/40 p-5">
              <div
                aria-hidden="true"
                className="flex h-44 items-end justify-between gap-3 border-b border-border pb-3"
              >
                {PLACEHOLDER_WEEK_BARS.map((bar) => (
                  <div
                    key={bar.day}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div
                      className="w-full max-w-9 rounded-t-md bg-primary/25"
                      style={{ height: `${bar.heightPercent}%` }}
                    />
                  </div>
                ))}
              </div>
              <div
                aria-hidden="true"
                className="mt-2 flex items-center justify-between gap-3 text-center text-xs text-muted-foreground"
              >
                {PLACEHOLDER_WEEK_BARS.map((bar) => (
                  <span key={bar.day} className="flex-1">
                    {bar.day}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-center text-xs text-muted-foreground">
                Illustrative placeholder layout — connects to real chart data in a
                later milestone.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <section aria-labelledby="micronutrients-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="micronutrients-heading"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Micronutrient Targets
          </h2>
          <Badge variant="muted">Placeholder Section</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLACEHOLDER_MICRONUTRIENTS.map((item) => (
            <Card key={item.id}>
              <CardContent className="space-y-2.5 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    {item.name}
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {item.dailyValue}
                  </span>
                </div>
                <p className="text-lg font-semibold tracking-tight text-foreground tabular-nums">
                  {item.amount}
                </p>
                <div
                  aria-hidden="true"
                  className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
                >
                  <div className="h-full w-0 rounded-full bg-primary" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
