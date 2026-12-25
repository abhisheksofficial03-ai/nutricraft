"use client";

import Link from "next/link";
import { useState } from "react";
import { RecipeCard, RecipeCardSkeleton } from "@/components/recipes/recipe-card";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PLACEHOLDER_RECIPES, RECIPE_CATEGORIES } from "@/data/placeholders";
import { cn } from "@/lib/cn";
import type { RecipeCategory } from "@/types/recipe";

export function RecipeBrowser() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | RecipeCategory>(
    "All"
  );
  const [showSkeletonPreview, setShowSkeletonPreview] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredRecipes = PLACEHOLDER_RECIPES.filter((recipe) => {
    const matchesCategory =
      selectedCategory === "All" || recipe.category === selectedCategory;
    const matchesQuery =
      !normalizedQuery ||
      recipe.title.toLowerCase().includes(normalizedQuery) ||
      recipe.description.toLowerCase().includes(normalizedQuery) ||
      recipe.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery));
    return matchesCategory && matchesQuery;
  });

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setShowSkeletonPreview(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-4 pt-5 sm:pt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <label htmlFor="recipe-search" className="sr-only">
                Search recipes
              </label>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                id="recipe-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search recipes, ingredients, or tags..."
                className="h-10 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={showSkeletonPreview ? "secondary" : "outline"}
                size="sm"
                aria-pressed={showSkeletonPreview}
                onClick={() => setShowSkeletonPreview((prev) => !prev)}
              >
                {showSkeletonPreview ? "Show Recipes" : "Preview Loading State"}
              </Button>
            </div>
          </div>

          <div
            role="group"
            aria-label="Filter recipes by meal category"
            className="flex flex-wrap items-center gap-2"
          >
            {RECIPE_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                  )}
                >
                  {category}
                </button>
              );
            })}
            <span className="ml-auto text-xs text-muted-foreground">
              {showSkeletonPreview
                ? "Loading preview"
                : `${filteredRecipes.length} ${
                    filteredRecipes.length === 1 ? "recipe" : "recipes"
                  } shown`}
            </span>
          </div>
        </CardContent>
      </Card>

      {showSkeletonPreview ? (
        <div
          aria-live="polite"
          aria-busy="true"
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <RecipeCardSkeleton key={index} />
          ))}
        </div>
      ) : filteredRecipes.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-muted-foreground">
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </div>
            <h2 className="text-base font-semibold text-foreground">
              No matching recipes found
            </h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Try adjusting your search or category filter, or start a new custom
              recipe draft.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                Clear Filters
              </Button>
              <Link
                href="/recipes/create"
                className={buttonStyles({ variant: "primary", size: "sm" })}
              >
                Create Recipe
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
