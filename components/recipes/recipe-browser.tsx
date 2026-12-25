"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { RecipeCard, RecipeCardSkeleton } from "@/components/recipes/recipe-card";
import { RecipeModal } from "@/components/recipes/recipe-modal";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { PLACEHOLDER_RECIPES, RECIPE_CATEGORIES } from "@/data/placeholders";
import { cn } from "@/lib/cn";
import type { RecipeCategory, RecipePreview } from "@/types/recipe";

export function RecipeBrowser() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | RecipeCategory>(
    "All"
  );
  const [showSkeletonPreview, setShowSkeletonPreview] = useState(false);
  const [activeRecipe, setActiveRecipe] = useState<RecipePreview | null>(null);

  const featuredRecipe = PLACEHOLDER_RECIPES.find((item) => item.featured);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltering = Boolean(normalizedQuery) || selectedCategory !== "All";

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
    <div className="space-y-8">
      {/* Featured recipe editorial spotlight (shown when browsing all) */}
      {featuredRecipe && !isFiltering && !showSkeletonPreview ? (
        <section
          aria-label="Featured recipe spotlight"
          className="nc-animate-in group grid overflow-hidden rounded-[2rem] border border-border bg-surface shadow-[var(--shadow-card)] lg:grid-cols-12"
        >
          <div className="relative min-h-[260px] overflow-hidden bg-surface-muted lg:col-span-7 lg:min-h-[380px]">
            <Image
              src={featuredRecipe.image}
              alt={featuredRecipe.imageAlt}
              fill
              sizes="(max-width: 1024px) 100vw, 58vw"
              preload
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              <Badge variant="glass">Chef&apos;s Pick</Badge>
              <Badge variant="glass">{featuredRecipe.category}</Badge>
            </div>
          </div>

          <div className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:col-span-5 lg:p-10">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                Featured Dish
              </p>
              <h2 className="font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl sm:leading-tight">
                {featuredRecipe.title}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {featuredRecipe.description}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-surface-muted/85 p-3.5 text-center">
              <div>
                <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                  Prep
                </p>
                <p className="mt-0.5 font-display text-lg font-medium text-foreground tabular-nums">
                  {featuredRecipe.prepMinutes}m
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                  Energy
                </p>
                <p className="mt-0.5 font-display text-lg font-medium text-foreground tabular-nums">
                  {featuredRecipe.calories}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                  Protein
                </p>
                <p className="mt-0.5 font-display text-lg font-medium text-secondary tabular-nums">
                  {featuredRecipe.proteinGrams}g
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="primary"
                size="md"
                onClick={() => setActiveRecipe(featuredRecipe)}
              >
                Quick Preview
              </Button>
              <Link
                href="/recipes/create"
                className={buttonStyles({ variant: "outline", size: "md" })}
              >
                Adapt Recipe
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* Search & Category Filter Bar */}
      <div className="rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-soft)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <label htmlFor="recipe-search" className="sr-only">
              Search recipes
            </label>
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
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
              placeholder="Search dishes, ingredients, or dietary tags..."
              className="h-11 w-full rounded-full border border-border bg-background pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter recipes by meal category"
              className="flex flex-wrap items-center gap-1.5"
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
                      "rounded-full border px-3.5 py-2 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer",
                      active
                        ? "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-soft)]"
                        : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:bg-surface-muted hover:text-foreground"
                    )}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <Button
              variant={showSkeletonPreview ? "secondary" : "outline"}
              size="sm"
              aria-pressed={showSkeletonPreview}
              onClick={() => setShowSkeletonPreview((prev) => !prev)}
            >
              {showSkeletonPreview ? "Show Dishes" : "Loading View"}
            </Button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted-foreground">
          <span>
            {showSkeletonPreview
              ? "Previewing skeleton loading cards"
              : `Showing ${filteredRecipes.length} curated sample ${
                  filteredRecipes.length === 1 ? "recipe" : "recipes"
                } — click any card to preview nutrition.`}
          </span>
          {isFiltering ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="font-medium text-primary hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      </div>

      {/* Grid / Loading / Empty states */}
      {showSkeletonPreview ? (
        <div
          aria-live="polite"
          aria-busy="true"
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <RecipeCardSkeleton key={index} />
          ))}
        </div>
      ) : filteredRecipes.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRecipes.map((recipe, index) => (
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
      ) : (
        <div className="rounded-3xl border border-dashed border-border-strong bg-surface px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <svg
              aria-hidden="true"
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2a10 10 0 1 0 10 10" />
              <path d="M12 12 20 4" />
              <path d="M15 4h5v5" />
            </svg>
          </div>
          <h2 className="font-display text-2xl font-medium text-foreground">
            Nothing on the table for that filter
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Try clearing your search or picking another meal category, or craft a
            brand-new recipe draft in the builder.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Button variant="outline" size="md" onClick={handleResetFilters}>
              Clear Filters
            </Button>
            <Link
              href="/recipes/create"
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              Create Recipe
            </Link>
          </div>
        </div>
      )}

      <RecipeModal recipe={activeRecipe} onClose={() => setActiveRecipe(null)} />
    </div>
  );
}
