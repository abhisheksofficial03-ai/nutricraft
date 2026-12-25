import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Virtual Kitchen",
  description: "Reserved workspace for the future interactive 3D Virtual Kitchen.",
};

const PLANNED_FEATURES = [
  {
    title: "Interactive Prep Bench",
    description:
      "Space reserved for placing ingredients, cookware, and portion guides on a live 3D countertop.",
  },
  {
    title: "Visual Portion Scaling",
    description:
      "Adjust servings and preview relative ingredient quantities spatially before cooking.",
  },
  {
    title: "Step-by-Step Station View",
    description:
      "Synchronize custom recipe steps with focused preparation zones and timers.",
  },
] as const;

export default function VirtualKitchenPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Future 3D Space"
        title="Virtual Kitchen"
        description="This workspace is reserved for the upcoming interactive 3D kitchen experience. No 3D engine or rendering dependencies are loaded in this milestone."
        actions={
          <Link
            href="/recipes/create"
            className={buttonStyles({ variant: "outline", size: "md" })}
          >
            Open Recipe Builder
          </Link>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-muted/60 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Badge variant="primary">Reserved Viewport</Badge>
            <span className="text-xs text-muted-foreground">
              3D Kitchen Canvas · Planned
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-muted-foreground">
              Camera Controls
            </span>
            <span className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-muted-foreground">
              Ingredient Tray
            </span>
            <span className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-muted-foreground">
              Lighting Presets
            </span>
          </div>
        </div>

        <div className="relative flex min-h-[340px] flex-col items-center justify-center bg-background px-6 py-16 text-center sm:min-h-[420px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 rounded-2xl border border-dashed border-border bg-[radial-gradient(circle_at_center,var(--primary-soft)_0%,transparent_65%)] opacity-70 sm:inset-6"
          />

          <div className="relative z-10 max-w-md space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface text-primary shadow-xs">
              <svg
                aria-hidden="true"
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                <path d="m3.3 7 8.7 5 8.7-5" />
                <path d="M12 22V12" />
              </svg>
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                3D Virtual Kitchen Coming Soon
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                This viewport container is ready to mount the future interactive
                3D scene without altering navigation, layout spacing, or surrounding
                controls.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <Link
                href="/recipes"
                className={buttonStyles({ variant: "primary", size: "sm" })}
              >
                Explore Recipes Meanwhile
              </Link>
              <Link
                href="/dashboard"
                className={buttonStyles({ variant: "outline", size: "sm" })}
              >
                Return to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </Card>

      <section aria-labelledby="planned-capabilities-heading" className="space-y-4">
        <h2
          id="planned-capabilities-heading"
          className="text-lg font-semibold tracking-tight text-foreground"
        >
          Planned Workspace Capabilities
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {PLANNED_FEATURES.map((feature) => (
            <Card key={feature.title}>
              <CardHeader>
                <CardTitle>{feature.title}</CardTitle>
                <CardDescription>{feature.description}</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <Badge variant="outline">Planned Milestone</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
