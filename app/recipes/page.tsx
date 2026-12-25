import type { Metadata } from "next";
import Link from "next/link";
import { RecipeBrowser } from "@/components/recipes/recipe-browser";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Recipes",
  description: "Discover appetizing sample recipes with search, category filters, and nutrition previews.",
};

export default function RecipesPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Recipe Discovery"
        title="Curated Dishes"
        description="Explore sample meals photographed for the NutriCraft studio. Filter by meal category, search keywords, preview loading states, or click any card for details."
        actions={
          <Link
            href="/recipes/create"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            + Create Recipe
          </Link>
        }
      />

      <RecipeBrowser />
    </div>
  );
}
