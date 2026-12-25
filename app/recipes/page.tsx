import type { Metadata } from "next";
import Link from "next/link";
import { RecipeBrowser } from "@/components/recipes/recipe-browser";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Recipes",
  description: "Browse, search, and filter NutriCraft recipe placeholders.",
};

export default function RecipesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Recipe Library"
        title="Recipes"
        description="Explore sample meals, test category filtering and search, or preview loading and empty states before backend storage is connected."
        actions={
          <Link
            href="/recipes/create"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            Create Recipe
          </Link>
        }
      />

      <RecipeBrowser />
    </div>
  );
}
