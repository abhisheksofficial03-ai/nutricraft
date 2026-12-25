import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RecipePreview } from "@/types/recipe";

export function RecipeCard({ recipe }: { recipe: RecipePreview }) {
  return (
    <Card className="flex h-full flex-col transition-colors hover:border-primary/40">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="primary">{recipe.category}</Badge>
          <span className="text-xs text-muted-foreground">{recipe.updatedLabel}</span>
        </div>
        <CardTitle className="mt-2 text-lg leading-snug">{recipe.title}</CardTitle>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {recipe.description}
        </p>
      </CardHeader>

      <CardContent className="mt-auto space-y-4">
        <dl className="grid grid-cols-3 gap-2 rounded-xl bg-surface-muted px-3 py-2.5 text-center">
          <div>
            <dt className="text-[11px] text-muted-foreground">Prep</dt>
            <dd className="text-sm font-semibold text-foreground tabular-nums">
              {recipe.prepMinutes}m
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-foreground">Energy</dt>
            <dd className="text-sm font-semibold text-foreground tabular-nums">
              {recipe.calories}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-foreground">Protein</dt>
            <dd className="text-sm font-semibold text-foreground tabular-nums">
              {recipe.proteinGrams}g
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-1.5">
          {recipe.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
          <span className="ml-auto text-xs text-muted-foreground">
            {recipe.servings} {recipe.servings === 1 ? "serving" : "servings"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export function RecipeCardSkeleton() {
  return (
    <Card aria-hidden="true" className="flex h-full flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="h-5 w-16 animate-pulse rounded-full bg-surface-muted" />
          <div className="h-3.5 w-20 animate-pulse rounded bg-surface-muted" />
        </div>
        <div className="mt-2 h-6 w-3/4 animate-pulse rounded bg-surface-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
      </CardHeader>
      <CardContent className="mt-auto space-y-4">
        <div className="h-14 w-full animate-pulse rounded-xl bg-surface-muted" />
        <div className="flex gap-1.5">
          <div className="h-5 w-20 animate-pulse rounded-full bg-surface-muted" />
          <div className="h-5 w-16 animate-pulse rounded-full bg-surface-muted" />
        </div>
      </CardContent>
    </Card>
  );
}
