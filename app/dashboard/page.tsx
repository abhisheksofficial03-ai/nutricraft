import type { Metadata } from "next";
import Link from "next/link";
import { NutritionStatCard } from "@/components/nutrition/nutrition-stat-card";
import { RecipeCard } from "@/components/recipes/recipe-card";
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
  DASHBOARD_NUTRITION_METRICS,
  PLACEHOLDER_RECIPES,
} from "@/data/placeholders";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Overview of your nutrition targets, recent recipes, and quick actions.",
};

const QUICK_ACTIONS = [
  {
    title: "Create a New Recipe",
    description: "Draft ingredients, quantities, and units in the builder.",
    href: "/recipes/create",
    cta: "Start Draft",
  },
  {
    title: "Browse Recipe Library",
    description: "Filter placeholder meals by category or keyword.",
    href: "/recipes",
    cta: "View Recipes",
  },
  {
    title: "Inspect Nutrition Overview",
    description: "Review macro, micronutrient, and chart placeholder areas.",
    href: "/nutrition",
    cta: "Open Nutrition",
  },
  {
    title: "Preview Virtual Kitchen",
    description: "Visit the workspace reserved for the future 3D experience.",
    href: "/kitchen",
    cta: "Open Kitchen",
  },
] as const;

export default function DashboardPage() {
  const recentRecipes = PLACEHOLDER_RECIPES.slice(0, 3);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title="Welcome to NutriCraft"
        description="Your daily snapshot of recipe activity, nutrition targets, and shortcuts across the application shell."
        actions={
          <>
            <Link
              href="/recipes"
              className={buttonStyles({ variant: "outline", size: "md" })}
            >
              Browse Recipes
            </Link>
            <Link
              href="/recipes/create"
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              Create Recipe
            </Link>
          </>
        }
      />

      <section aria-labelledby="nutrition-summary-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="nutrition-summary-heading"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Nutrition Summary
          </h2>
          <Badge variant="muted">Placeholder Values</Badge>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DASHBOARD_NUTRITION_METRICS.map((metric) => (
            <NutritionStatCard key={metric.id} metric={metric} />
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <section
          aria-labelledby="recent-recipes-heading"
          className="space-y-4 lg:col-span-2"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="recent-recipes-heading"
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              Recent Recipes
            </h2>
            <Link
              href="/recipes"
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {recentRecipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </section>

        <section aria-labelledby="quick-actions-heading" className="space-y-4">
          <h2
            id="quick-actions-heading"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Quick Actions
          </h2>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Jump Right In</CardTitle>
              <CardDescription>
                Common workflows across NutriCraft routes.
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border pt-0">
              {QUICK_ACTIONS.map((action) => (
                <div
                  key={action.href}
                  className="flex flex-col gap-2 py-4 first:pt-2 last:pb-1"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {action.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {action.description}
                    </p>
                  </div>
                  <Link
                    href={action.href}
                    className={buttonStyles({
                      variant: "secondary",
                      size: "sm",
                      className: "w-fit",
                    })}
                  >
                    {action.cta}
                  </Link>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
