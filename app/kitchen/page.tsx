import type { Metadata } from "next";
import Image from "next/image";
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
import { HERO_MEDIA } from "@/data/placeholders";

export const metadata: Metadata = {
  title: "Virtual Kitchen",
  description: "Architectural preview of the upcoming interactive 3D Virtual Kitchen experience.",
};

const PLANNED_CAPABILITIES = [
  {
    step: "01",
    title: "Spatial Prep Counter",
    description:
      "Arrange fresh ingredients, prep bowls, and cookware across a sunlit interactive countertop before you begin cooking.",
  },
  {
    step: "02",
    title: "Visual Portion Scaling",
    description:
      "Adjust servings and immediately see relative ingredient volumes change in harmony with your recipe builder draft.",
  },
  {
    step: "03",
    title: "Guided Station Flow",
    description:
      "Move through chopping, roasting, and plating cues alongside timers tailored to the meal you designed.",
  },
] as const;

export default function VirtualKitchenPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Future 3D Studio"
        title="Virtual Kitchen"
        description="A calm visual introduction to our upcoming interactive 3D kitchen experience. Actual 3D rendering is intentionally deferred to a later milestone."
        actions={
          <Link
            href="/recipes/create"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            Open Recipe Builder
          </Link>
        }
      />

      {/* Immersive Photographic Concept Viewport */}
      <section
        aria-label="Virtual Kitchen concept showcase"
        className="nc-animate-in overflow-hidden rounded-[2rem] border border-border bg-surface shadow-[var(--shadow-elevated)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-muted/70 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Badge variant="primary">Concept Preview</Badge>
            <span className="text-xs font-medium text-muted-foreground">
              Interactive 3D Canvas · Not Yet Active
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {["Orbit View", "Ingredient Tray", "Portion Scale"].map((control) => (
              <span
                key={control}
                className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground"
              >
                {control}
              </span>
            ))}
          </div>
        </div>

        <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted sm:aspect-[16/9] lg:aspect-[21/10]">
          <Image
            src={HERO_MEDIA.virtualKitchen}
            alt={HERO_MEDIA.virtualKitchenAlt}
            fill
            sizes="(max-width: 1280px) 100vw, 1280px"
            preload
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10"
          />

          <div className="absolute right-6 bottom-6 left-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end lg:right-10 lg:bottom-8 lg:left-10">
            <div className="max-w-xl space-y-2 text-white">
              <Badge variant="glass">3D Experience Planned</Badge>
              <h2 className="font-display text-2xl font-medium tracking-tight sm:text-3xl lg:text-4xl">
                Designed for hands-on visual meal preparation.
              </h2>
              <p className="text-sm leading-relaxed text-white/85 sm:text-base">
                This frame holds space for the future 3D scene so the rest of
                NutriCraft remains cohesive, grounded, and ready to connect.
              </p>
            </div>

            <Link
              href="/recipes"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-[#1c1915] shadow-md transition-all hover:bg-[#fbf7f0] active:scale-[0.98]"
            >
              Browse Sample Recipes
            </Link>
          </div>
        </div>
      </section>

      {/* Planned Experience Pillars */}
      <section aria-labelledby="planned-capabilities-heading" className="space-y-5">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-secondary uppercase">
            Roadmap Preview
          </p>
          <h2
            id="planned-capabilities-heading"
            className="mt-1 font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl"
          >
            What we are shaping for this space
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {PLANNED_CAPABILITIES.map((feature, index) => (
            <Card
              key={feature.step}
              className={`nc-animate-in nc-stagger-${index + 1} hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)]`}
            >
              <CardHeader>
                <span className="font-display text-2xl font-medium text-primary tabular-nums">
                  {feature.step}
                </span>
                <CardTitle className="mt-1 text-xl">{feature.title}</CardTitle>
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
