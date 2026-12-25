import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { NutritionStatCard } from "@/components/nutrition/nutrition-stat-card";
import { RecipeShowcaseGrid } from "@/components/recipes/recipe-showcase-grid";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DASHBOARD_NUTRITION_METRICS,
  HERO_MEDIA,
  PLACEHOLDER_RECIPES,
} from "@/data/placeholders";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Personal culinary snapshot featuring recent recipes, nutrition rings, and quick actions.",
};

const QUICK_ACTIONS = [
  {
    title: "Create a New Recipe",
    description: "Draft ingredients, quantities, and units in the builder.",
    href: "/recipes/create",
    cta: "Open Builder",
    variant: "primary" as const,
  },
  {
    title: "Browse Recipe Library",
    description: "Search and filter sample meals with quick previews.",
    href: "/recipes",
    cta: "Explore Dishes",
    variant: "outline" as const,
  },
  {
    title: "Nutrition Breakdown",
    description: "View macro ratios, micronutrient slots, and trend frame.",
    href: "/nutrition",
    cta: "View Insights",
    variant: "outline" as const,
  },
] as const;

export default function DashboardPage() {
  const featuredDish = PLACEHOLDER_RECIPES[0];

  return (
    <div className="space-y-10">
      {/* Warm Personalized Welcome Banner */}
      <section className="nc-animate-in grid overflow-hidden rounded-[2rem] border border-border bg-surface shadow-[var(--shadow-card)] lg:grid-cols-12">
        <div className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:col-span-7 lg:p-10">
          <div className="space-y-2.5">
            <Badge variant="primary">Culinary Dashboard · Preview</Badge>
            <h1 className="font-display text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              Good evening, let&apos;s cook something balanced.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Here is your warm overview of sample recipes, placeholder daily
              nutrition rings, and shortcuts across NutriCraft.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/recipes/create"
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              Create Recipe
            </Link>
            <Link
              href="/recipes"
              className={buttonStyles({ variant: "outline", size: "md" })}
            >
              Browse All Dishes
            </Link>
          </div>
        </div>

        <div className="relative min-h-[240px] overflow-hidden bg-surface-muted lg:col-span-5">
          <Image
            src={featuredDish.image}
            alt={featuredDish.imageAlt}
            fill
            sizes="(max-width: 1024px) 100vw, 42vw"
            preload
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent"
          />
          <div className="absolute right-5 bottom-5 left-5 text-white">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-white/80 uppercase">
              Dish Highlight
            </p>
            <p className="mt-0.5 font-display text-xl font-medium">
              {featuredDish.title}
            </p>
            <p className="mt-1 text-xs text-white/85 tabular-nums">
              {featuredDish.prepMinutes} min · {featuredDish.calories} kcal ·{" "}
              {featuredDish.proteinGrams}g protein (sample)
            </p>
          </div>
        </div>
      </section>

      {/* Nutrition Overview Rings */}
      <section aria-labelledby="nutrition-summary-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="nutrition-summary-heading"
              className="font-display text-2xl font-medium tracking-tight text-foreground"
            >
              Today&apos;s Nutrition Snapshot
            </h2>
            <p className="text-xs text-muted-foreground">
              Illustrative ring indicators — connect live meal logs in a later milestone.
            </p>
          </div>
          <Link
            href="/nutrition"
            className="text-sm font-medium text-primary hover:underline"
          >
            Open Nutrition &rarr;
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DASHBOARD_NUTRITION_METRICS.map((metric) => (
            <NutritionStatCard key={metric.id} metric={metric} />
          ))}
        </div>
      </section>

      {/* Main Split: Recent Recipes + Sidebar */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <section
          aria-labelledby="recent-recipes-heading"
          className="space-y-4 lg:col-span-8"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="recent-recipes-heading"
              className="font-display text-2xl font-medium tracking-tight text-foreground"
            >
              Recent Recipes
            </h2>
            <Link
              href="/recipes"
              className="text-sm font-medium text-primary hover:underline"
            >
              View library &rarr;
            </Link>
          </div>

          <RecipeShowcaseGrid
            recipes={PLACEHOLDER_RECIPES}
            columnsClassName="grid gap-5 sm:grid-cols-2"
          />
        </section>

        <aside className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xl">Quick Actions</CardTitle>
              <CardDescription>
                Jump straight into recipe planning or nutrition review.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-1">
              {QUICK_ACTIONS.map((action) => (
                <div
                  key={action.href}
                  className="rounded-2xl border border-border bg-surface-muted/45 p-4 transition-colors hover:border-border-strong"
                >
                  <h3 className="text-sm font-semibold text-foreground">
                    {action.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {action.description}
                  </p>
                  <Link
                    href={action.href}
                    className={buttonStyles({
                      variant: action.variant,
                      size: "sm",
                      className: "mt-3",
                    })}
                  >
                    {action.cta}
                  </Link>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Virtual Kitchen Teaser Card */}
          <Card className="overflow-hidden">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
              <Image
                src={HERO_MEDIA.virtualKitchen}
                alt={HERO_MEDIA.virtualKitchenAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover"
              />
              <div className="absolute top-3 left-3">
                <Badge variant="glass">Coming Soon</Badge>
              </div>
            </div>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Virtual Kitchen Preview</CardTitle>
              <CardDescription>
                Explore the reserved visual workspace planned for our future 3D
                meal-prep experience.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <Link
                href="/kitchen"
                className={buttonStyles({
                  variant: "secondary",
                  size: "sm",
                  className: "w-full",
                })}
              >
                Visit Virtual Kitchen
              </Link>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
