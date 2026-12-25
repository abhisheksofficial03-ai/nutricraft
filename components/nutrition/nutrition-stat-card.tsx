import { Card, CardContent } from "@/components/ui/card";
import type { NutritionMetric } from "@/types/recipe";

export function NutritionStatCard({ metric }: { metric: NutritionMetric }) {
  return (
    <Card>
      <CardContent className="pt-5 sm:pt-6">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {metric.label}
        </p>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
          {metric.value}
        </p>
        <p className="mt-1 text-xs font-medium text-primary">{metric.target}</p>
        {typeof metric.percent === "number" ? (
          <div
            aria-hidden="true"
            className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
          >
            <div
              className="h-full rounded-full bg-primary/45"
              style={{ width: `${Math.min(100, Math.max(0, metric.percent))}%` }}
            />
          </div>
        ) : null}
        <p className="mt-2.5 text-xs text-muted-foreground">{metric.detail}</p>
      </CardContent>
    </Card>
  );
}
