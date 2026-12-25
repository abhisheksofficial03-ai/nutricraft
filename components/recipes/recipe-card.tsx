"use client";

import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import type { RecipePreview } from "@/types/recipe";

export function RecipeCard({
  recipe,
  onSelect,
  className,
}: {
  recipe: RecipePreview;
  onSelect?: (recipe: RecipePreview) => void;
  className?: string;
}) {
  const interactive = typeof onSelect === "function";

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:border-border-strong hover:shadow-[var(--shadow-card)]",
        interactive && "cursor-pointer",
        className
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-muted">
        <Image
          src={recipe.image}
          alt={recipe.imageAlt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
        />

        <div className="absolute top-3.5 right-3.5 left-3.5 flex items-center justify-between gap-2">
          <Badge variant="glass">{recipe.category}</Badge>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
            <svg
              aria-hidden="true"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            {recipe.prepMinutes} min
          </span>
        </div>

        <div className="absolute bottom-3 left-3.5 flex items-center gap-2 text-xs font-medium text-white">
          <span className="tabular-nums">{recipe.calories} kcal</span>
          <span aria-hidden="true" className="opacity-60">
            ·
          </span>
          <span className="tabular-nums">{recipe.proteinGrams}g protein</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{recipe.difficulty} prep</span>
          <span>{recipe.updatedLabel}</span>
        </div>

        <h3 className="mt-1.5 font-display text-xl font-medium leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
          {interactive ? (
            <button
              type="button"
              onClick={() => onSelect(recipe)}
              className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-md cursor-pointer after:absolute after:inset-0"
            >
              {recipe.title}
            </button>
          ) : (
            recipe.title
          )}
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {recipe.description}
        </p>

        <div className="mt-auto pt-4">
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-surface-muted/80 px-3 py-2 text-center">
            <div>
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Protein
              </p>
              <p className="text-xs font-semibold text-secondary tabular-nums">
                {recipe.proteinGrams}g
              </p>
            </div>
            <div>
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Carbs
              </p>
              <p className="text-xs font-semibold text-accent-warm tabular-nums">
                {recipe.carbsGrams}g
              </p>
            </div>
            <div>
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Fat
              </p>
              <p className="text-xs font-semibold text-primary tabular-nums">
                {recipe.fatGrams}g
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {recipe.tags.slice(0, 2).map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {recipe.servings} {recipe.servings === 1 ? "serving" : "servings"}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

export function RecipeCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface"
    >
      <div className="aspect-[4/3] w-full animate-pulse bg-surface-muted" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex justify-between">
          <div className="h-3 w-16 animate-pulse rounded-full bg-surface-muted" />
          <div className="h-3 w-20 animate-pulse rounded-full bg-surface-muted" />
        </div>
        <div className="h-6 w-3/4 animate-pulse rounded-lg bg-surface-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
        <div className="mt-auto h-12 w-full animate-pulse rounded-2xl bg-surface-muted" />
      </div>
    </div>
  );
}
