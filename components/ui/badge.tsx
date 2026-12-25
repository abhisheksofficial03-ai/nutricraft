import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant =
  | "default"
  | "primary"
  | "secondary"
  | "warm"
  | "muted"
  | "outline"
  | "glass";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-surface-muted text-foreground border border-transparent",
  primary: "bg-primary-soft text-primary border border-primary/15",
  secondary: "bg-secondary-soft text-secondary border border-secondary/15",
  warm: "bg-accent-warm-soft text-foreground border border-accent-warm/25",
  muted: "bg-surface-muted text-muted-foreground border border-transparent",
  outline: "bg-transparent text-muted-foreground border border-border",
  glass: "bg-black/50 text-white border border-white/20 backdrop-blur-sm",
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
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}
