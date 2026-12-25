import type { Metadata } from "next";
import Link from "next/link";
import { LiveRecipeBrowser } from "@/components/recipes/live-recipe-browser";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Recipes",
  description:
    "Browse database-backed NutriCraft recipes, view calculated nutrition, and place prototype orders.",
};

export default function RecipesPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="PostgreSQL Recipe Library"
        title="Recipes"
        description="Every dish below loads directly from PostgreSQL with real deterministic nutrition calculated from stored ingredient references. Click any recipe to inspect or place an order."
        actions={
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/kitchen"
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              Open Virtual Kitchen
            </Link>
            <Link
              href="/recipes/create"
              className={buttonStyles({ variant: "outline", size: "md" })}
            >
              + Create Recipe
            </Link>
          </div>
        }
      />

      <LiveRecipeBrowser />
    </div>
  );
}
