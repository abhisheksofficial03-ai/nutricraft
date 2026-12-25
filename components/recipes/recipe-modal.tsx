"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import type { RecipePreview } from "@/types/recipe";

export function RecipeModal({
  recipe,
  onClose,
}: {
  recipe: RecipePreview | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!recipe) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [recipe, onClose]);

  if (!recipe) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-modal-title"
      className="nc-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="nc-modal-in relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-surface shadow-[var(--shadow-elevated)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-muted">
          <Image
            src={recipe.image}
            alt={recipe.imageAlt}
            fill
            sizes="(max-width: 768px) 100vw, 672px"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20"
          />
          <button
            type="button"
            aria-label="Close recipe preview"
            onClick={onClose}
            className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            <svg
              aria-hidden="true"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>

          <div className="absolute right-5 bottom-4 left-5 flex flex-wrap items-end justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Badge variant="glass">{recipe.category}</Badge>
              <Badge variant="glass">{recipe.prepMinutes} min</Badge>
              <Badge variant="glass">
                {recipe.servings} {recipe.servings === 1 ? "serving" : "servings"}
              </Badge>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6 sm:p-7">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Sample Recipe Preview
            </p>
            <h2
              id="recipe-modal-title"
              className="font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl"
            >
              {recipe.title}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {recipe.description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-surface-muted p-3.5 text-center">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Energy
              </p>
              <p className="mt-1 font-display text-xl font-medium text-foreground tabular-nums">
                {recipe.calories}
              </p>
              <p className="text-[11px] text-muted-foreground">kcal / serv.</p>
            </div>
            <div className="rounded-2xl bg-secondary-soft p-3.5 text-center">
              <p className="text-[11px] font-medium tracking-wider text-secondary uppercase">
                Protein
              </p>
              <p className="mt-1 font-display text-xl font-medium text-secondary tabular-nums">
                {recipe.proteinGrams}g
              </p>
              <p className="text-[11px] text-muted-foreground">sample</p>
            </div>
            <div className="rounded-2xl bg-accent-warm-soft p-3.5 text-center">
              <p className="text-[11px] font-medium tracking-wider text-accent-warm uppercase">
                Carbs
              </p>
              <p className="mt-1 font-display text-xl font-medium text-foreground tabular-nums">
                {recipe.carbsGrams}g
              </p>
              <p className="text-[11px] text-muted-foreground">sample</p>
            </div>
            <div className="rounded-2xl bg-primary-soft p-3.5 text-center">
              <p className="text-[11px] font-medium tracking-wider text-primary uppercase">
                Fat
              </p>
              <p className="mt-1 font-display text-xl font-medium text-primary tabular-nums">
                {recipe.fatGrams}g
              </p>
              <p className="text-[11px] text-muted-foreground">sample</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {recipe.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>

          <p className="rounded-2xl border border-border bg-surface-muted/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            Illustrative preview only. Full step-by-step instructions and
            ingredient editing connected to a database will arrive in a later
            milestone.
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className={buttonStyles({ variant: "outline", size: "md" })}
            >
              Close
            </button>
            <Link
              href="/recipes/create"
              onClick={onClose}
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              Customize Similar Recipe
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
