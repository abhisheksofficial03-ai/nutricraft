"use client";

import { useState } from "react";
import { RecipeCard } from "@/components/recipes/recipe-card";
import { RecipeModal } from "@/components/recipes/recipe-modal";
import { cn } from "@/lib/cn";
import type { RecipePreview } from "@/types/recipe";

export function RecipeShowcaseGrid({
  recipes,
  columnsClassName = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3",
}: {
  recipes: readonly RecipePreview[];
  columnsClassName?: string;
}) {
  const [activeRecipe, setActiveRecipe] = useState<RecipePreview | null>(null);

  return (
    <>
      <div className={columnsClassName}>
        {recipes.map((recipe, index) => (
          <div
            key={recipe.id}
            className={cn(
              "nc-animate-in",
              index < 5 ? `nc-stagger-${index + 1}` : undefined
            )}
          >
            <RecipeCard recipe={recipe} onSelect={setActiveRecipe} />
          </div>
        ))}
      </div>

      <RecipeModal recipe={activeRecipe} onClose={() => setActiveRecipe(null)} />
    </>
  );
}
