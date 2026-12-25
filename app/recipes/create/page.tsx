import type { Metadata } from "next";
import Link from "next/link";
import { RecipeBuilder } from "@/components/recipes/recipe-builder";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Create Recipe",
  description: "Compose a custom recipe draft with ingredients, quantities, and units.",
};

export default function CreateRecipePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Recipe Builder"
        title="Create Recipe"
        description="Assemble a recipe name, servings, and ingredient measurements. This interface is a frontend skeleton; saving is simulated locally."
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
