import type { Metadata } from "next";
import Link from "next/link";
import { RecipeBuilder } from "@/components/recipes/recipe-builder";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Create Recipe",
  description: "Compose a custom recipe draft with ingredients, quantities, units, and a live preview summary.",
};

export default function CreateRecipePage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Recipe Studio"
        title="Create a Recipe"
        description="Build a meal from the pantry up with structured ingredient rows, quick-add suggestions, and a live draft summary. Saving is simulated locally until a backend is connected."
        actions={
          <Link
            href="/recipes"
            className={buttonStyles({ variant: "outline", size: "md" })}
          >
            Back to Recipes
          </Link>
        }
      />

      <RecipeBuilder />
    </div>
  );
}
