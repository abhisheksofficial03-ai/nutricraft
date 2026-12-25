import type { Metadata } from "next";
import Image from "next/image";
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
  HERO_MEDIA,
  NUTRITION_OVERVIEW_METRICS,
  PLACEHOLDER_MACROS,
  PLACEHOLDER_MICRONUTRIENTS,
} from "@/data/placeholders";

export const metadata: Metadata = {
  title: "Nutrition",
  description: "Visual overview of macronutrients, micronutrient targets, and weekly nutrition chart placeholders.",
};

const PLACEHOLDER_WEEK_BARS = [
  { day: "Mon", heightPercent: 56, accent: "bg-secondary/75" },
  { day: "Tue", heightPercent: 74, accent: "bg-primary/75" },
  { day: "Wed", heightPercent: 62, accent: "bg-secondary/75" },
  { day: "Thu", heightPercent: 84, accent: "bg-accent-warm/85" },
  { day: "Fri", heightPercent: 68, accent: "bg-secondary/75" },
  { day: "Sat", heightPercent: 76, accent: "bg-primary/75" },
  { day: "Sun", heightPercent: 60, accent: "bg-macro-fiber/75" },
] as const;

export default function NutritionPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Nutrition Studio"
        title="Balanced at a Glance"
        description="A calm, colorful workspace for macro balance, micronutrient references, and upcoming trends. Every figure shown here is an illustrative placeholder — not a personal health measurement."
        actions={
          <Link
            href="/recipes/create"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            Create Recipe
          </Link>
        }
      />

      {/* Overview Rings */}
      <section aria-labelledby="nutrition-overview-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="nutrition-overview-heading"
            className="font-display text-2xl font-medium tracking-tight text-foreground"
          >
            Overview Indicators
          </h2>
          <Badge variant="warm">Illustrative Placeholders Only</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NUTRITION_OVERVIEW_METRICS.map((metric) => (
            <NutritionStatCard key={metric.id} metric={metric} />
          ))}
        </div>
      </section>

      {/* Macro Breakdown + Weekly Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-xl">Macronutrient Balance</CardTitle>
              <Badge variant="outline">Sample Split</Badge>
            </div>
            <CardDescription>
              Visualizing how protein, carbohydrates, and healthy fats share the plate.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Segmented proportion strip */}
            <div className="space-y-2">
              <div
                aria-hidden="true"
                className="flex h-4 w-full overflow-hidden rounded-full bg-surface-muted"
              >
                {PLACEHOLDER_MACROS.map((macro) => (
                  <div
                    key={macro.id}
                    className={`nc-bar-fill ${macro.barClassName}`}
                    style={{ width: `${macro.sharePercent}%` }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                {PLACEHOLDER_MACROS.map((macro) => (
                  <span key={macro.id} className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${macro.dotClassName}`}
                    />
                    {macro.label}: {macro.sharePercent}%
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {PLACEHOLDER_MACROS.map((macro) => (
                <div
                  key={macro.id}
                  className="rounded-2xl bg-surface-muted/55 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-foreground">
                      {macro.label}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      {macro.grams} · {macro.targetGrams}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-2.5 w-full overflow-hidden rounded-full bg-surface"
                  >
                    <div
                      className={`nc-bar-fill h-full rounded-full ${macro.barClassName}`}
                      style={{ width: `${macro.sharePercent}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">{macro.note}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col lg:col-span-6">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-xl">Weekly Rhythm</CardTitle>
              <Badge variant="outline">Chart Placeholder</Badge>
            </div>
            <CardDescription>
              Reserved graphical frame for future multi-day energy and macro trends.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-5">
            <div className="flex flex-1 flex-col justify-end rounded-3xl border border-dashed border-border-strong bg-surface-muted/40 p-5 sm:p-6">
              <div
                aria-hidden="true"
                className="flex h-52 items-end justify-between gap-3 border-b border-border pb-3 sm:gap-4"
              >
                {PLACEHOLDER_WEEK_BARS.map((bar, index) => (
                  <div
                    key={bar.day}
                    className="flex h-full flex-1 flex-col items-center justify-end"
                  >
                    <div
                      className={`nc-col-fill nc-stagger-${Math.min(index + 1, 5)} w-full max-w-10 rounded-t-xl ${bar.accent}`}
                      style={{ height: `${bar.heightPercent}%` }}
                    />
                  </div>
                ))}
              </div>
              <div
                aria-hidden="true"
                className="mt-2.5 flex items-center justify-between gap-3 text-center text-xs font-medium text-muted-foreground sm:gap-4"
              >
                {PLACEHOLDER_WEEK_BARS.map((bar) => (
                  <span key={bar.day} className="flex-1">
                    {bar.day}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Illustrative column heights only — no real data connected.</span>
              <span className="font-medium text-secondary">Interactive chart planned</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Whole-Food Micronutrient Spotlight */}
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
              <Badge variant="glass">Whole-Food Sources</Badge>
              <h2
                id="micronutrients-heading"
                className="mt-2 font-display text-2xl font-medium tracking-tight"
              >
                Micronutrients start at the market.
              </h2>
              <p className="mt-1 text-sm text-white/85">
                Paired reference cards highlight everyday ingredients behind each
                vitamin and mineral.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {PLACEHOLDER_MICRONUTRIENTS.map((item) => (
            <Card key={item.id} className="hover:border-border-strong">
              <CardContent className="space-y-2 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    {item.name}
                  </h3>
                  <span className="text-xs font-medium text-muted-foreground">
                    {item.dailyValue}
                  </span>
                </div>
                <p className="font-display text-xl font-medium text-foreground tabular-nums">
                  {item.amount}
                </p>
                <div
                  aria-hidden="true"
                  className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
                >
                  <div className="h-full w-0 rounded-full bg-secondary" />
                </div>
                <p className="text-xs text-muted-foreground">
                  Common sources: {item.sourceHint}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
