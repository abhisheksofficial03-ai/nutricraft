import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant = "default" | "primary" | "muted" | "outline";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-surface-muted text-foreground border border-transparent",
  primary: "bg-primary-soft text-primary border border-transparent",
  muted: "bg-surface-muted text-muted-foreground border border-transparent",
  outline: "bg-transparent text-muted-foreground border border-border",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  variant = "default",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}
