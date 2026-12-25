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
import { NAV_ITEMS } from "@/lib/navigation";

export default function HomePage() {
  return (
    <div className="space-y-10 sm:space-y-12">
      <section className="rounded-3xl border border-border bg-surface px-6 py-12 shadow-xs sm:px-10 sm:py-16">
        <div className="max-w-2xl space-y-5">
          <Badge variant="primary">NutriCraft Workspace</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
            Craft balanced recipes with clarity and precision.
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            Plan custom meals, organize ingredients by unit, inspect nutrient
            targets, and prepare for an interactive virtual kitchen — all inside
            one clean frontend shell.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className={buttonStyles({ variant: "primary", size: "lg" })}
            >
              Open Dashboard
            </Link>
            <Link
              href="/recipes/create"
              className={buttonStyles({ variant: "outline", size: "lg" })}
            >
              Create Recipe
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="workspace-sections-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="workspace-sections-heading"
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              Explore Workspace Sections
            </h2>
            <p className="text-sm text-muted-foreground">
              Navigate directly to any frontend skeleton in this milestone.
            </p>
          </div>
          <Badge variant="outline">UI Shell Preview</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Card className="flex h-full flex-col transition-colors group-hover:border-primary/45 group-hover:bg-surface">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-2 text-base">
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className="text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    >
                      &rarr;
                    </span>
                  </CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto pt-0">
                  <span className="text-xs font-medium text-primary">
                    {item.href}
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
