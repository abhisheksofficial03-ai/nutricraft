import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { NutritionMetric } from "@/types/recipe";

const ACCENT_MAP = {
  primary: {
    stroke: "stroke-primary",
    dot: "bg-primary",
    soft: "bg-primary-soft",
    text: "text-primary",
  },
  secondary: {
    stroke: "stroke-secondary",
    dot: "bg-secondary",
    soft: "bg-secondary-soft",
    text: "text-secondary",
  },
  warm: {
    stroke: "stroke-accent-warm",
    dot: "bg-accent-warm",
    soft: "bg-accent-warm-soft",
    text: "text-accent-warm",
  },
  fiber: {
    stroke: "stroke-macro-fiber",
    dot: "bg-macro-fiber",
    soft: "bg-surface-muted",
    text: "text-macro-fiber",
  },
} as const;

export function NutritionStatCard({
  metric,
  className,
}: {
  metric: NutritionMetric;
  className?: string;
}) {
  const accent = ACCENT_MAP[metric.accent ?? "primary"];
  const clamped = Math.min(100, Math.max(0, metric.percent));
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <Card
      className={cn(
        "group hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--shadow-card)]",
        className
      )}
    >
      <CardContent className="flex items-start justify-between gap-4 pt-6">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", accent.dot)} />
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {metric.label}
            </p>
          </div>
          <p className="pt-1 font-display text-2xl font-medium tracking-tight text-foreground tabular-nums">
            {metric.value}
          </p>
          <p className={cn("text-xs font-medium", accent.text)}>{metric.target}</p>
          <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
            {metric.detail}
          </p>
        </div>

        <div
          aria-hidden="true"
          className="relative flex h-14 w-14 shrink-0 items-center justify-center"
        >
          <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
            <circle
              cx="28"
              cy="28"
              r={radius}
              fill="none"
              className="stroke-surface-muted"
              strokeWidth="4.5"
            />
            <circle
              cx="28"
              cy="28"
              r={radius}
              fill="none"
              className={cn(accent.stroke, "transition-all duration-700")}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              opacity="0.72"
            />
          </svg>
          <span className="absolute text-[11px] font-semibold text-muted-foreground tabular-nums">
            {clamped}%
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
