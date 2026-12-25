import type { Metadata } from "next";
import Link from "next/link";
import { LiveRecipeBuilder } from "@/components/recipes/live-recipe-builder";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Create Recipe",
  description:
    "Create and persist custom recipes to PostgreSQL with deterministic nutrition calculations.",
};

export default function CreateRecipePage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Recipe Builder"
        title="Create a Recipe"
        description="Build a recipe using live PostgreSQL ingredients with instant deterministic nutrition calculation and persistent storage."
        actions={
          <Link
            href="/recipes"
            className={buttonStyles({ variant: "outline", size: "md" })}
          >
            Back to Recipes
          </Link>
        }
      />

      <LiveRecipeBuilder />
    </div>
  );
}
