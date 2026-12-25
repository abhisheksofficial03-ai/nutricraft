import Image from "next/image";
import Link from "next/link";
import { RecipeShowcaseGrid } from "@/components/recipes/recipe-showcase-grid";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import {
  CATEGORY_SHOWCASE,
  HERO_MEDIA,
  PLACEHOLDER_RECIPES,
} from "@/data/placeholders";
import { cn } from "@/lib/cn";

const PILLARS = [
  {
    index: "01",
    title: "Built Around Real Ingredients",
    description:
      "Compose meals the way you actually cook — by whole foods, kitchen measures, and honest flavor pairings rather than cluttered spreadsheets.",
  },
  {
    index: "02",
    title: "Nutrition Without the Coldness",
    description:
      "Clear macro and micronutrient overviews designed to sit softly beside appetizing photography, keeping health goals inviting and readable.",
  },
  {
    index: "03",
    title: "Ready for the Virtual Kitchen",
    description:
      "A dedicated studio route is already sculpted for the future interactive 3D preparation experience — clean, spacious, and unhurried.",
  },
] as const;

export default function HomePage() {
  const featured = PLACEHOLDER_RECIPES[0];

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* Editorial Hero */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="nc-animate-in space-y-6 lg:col-span-6">
          <Badge variant="primary" className="px-3.5 py-1">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
            NutriCraft Culinary Studio
          </Badge>

          <h1 className="font-display text-4xl font-medium tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
            Nourishing food,{" "}
            <span className="italic text-primary">crafted</span> like you mean it.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Discover appetizing recipes, customize every ingredient and measure,
            and explore balanced nutrition inside a warm workspace built for home
            cooks and curious eaters.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/recipes"
              className={buttonStyles({ variant: "primary", size: "lg" })}
            >
              Explore Recipes
              <span aria-hidden="true">&rarr;</span>
            </Link>
            <Link
              href="/recipes/create"
              className={buttonStyles({ variant: "outline", size: "lg" })}
            >
              Create a Recipe
            </Link>
          </div>

          <dl className="grid max-w-md grid-cols-3 gap-4 border-t border-border pt-6">
            <div>
              <dt className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Recipes
              </dt>
              <dd className="mt-0.5 font-display text-xl font-medium text-foreground">
                Curated
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Themes
              </dt>
              <dd className="mt-0.5 font-display text-xl font-medium text-foreground">
                Light &amp; Dark
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Kitchen
              </dt>
              <dd className="mt-0.5 font-display text-xl font-medium text-secondary">
                Preview
              </dd>
            </div>
          </dl>
        </div>

        {/* Layered Hero Photography */}
        <div className="nc-animate-in nc-stagger-2 relative lg:col-span-6">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-border bg-surface-muted shadow-[var(--shadow-elevated)]">
            <Image
              src={HERO_MEDIA.homeHero}
              alt={HERO_MEDIA.homeHeroAlt}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              preload
              className="object-cover transition-transform duration-700 hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/45 to-transparent"
            />
          </div>

          {/* Floating featured dish card */}
          {featured ? (
            <Link
              href="/recipes"
              className="group mt-4 flex items-center gap-3.5 rounded-2xl border border-border bg-surface-elevated p-3 shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-0.5 sm:absolute sm:-bottom-6 sm:-left-6 sm:mt-0 sm:max-w-[300px]"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface-muted">
                <Image
                  src={featured.image}
                  alt={featured.imageAlt}
                  fill
                  sizes="64px"
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-primary uppercase">
                  Chef&apos;s Spotlight
                </p>
                <p className="truncate font-display text-sm font-medium text-foreground">
                  {featured.title}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {featured.prepMinutes} min · {featured.calories} kcal ·{" "}
                  {featured.proteinGrams}g P
                </p>
              </div>
            </Link>
          ) : null}

          {/* Floating nutrition note pill (desktop) */}
          <div className="hidden items-center gap-2.5 rounded-full border border-border bg-surface-elevated/95 px-4 py-2 shadow-[var(--shadow-card)] backdrop-blur-xs sm:absolute sm:top-5 sm:-right-4 sm:flex">
            <span className="flex h-2.5 w-2.5 rounded-full bg-secondary" />
            <span className="text-xs font-medium text-foreground">
              Whole-food macro balance
            </span>
          </div>
        </div>
      </section>

      {/* Food Categories Visual Strip */}
      <section aria-labelledby="categories-heading" className="space-y-6 pt-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Browse by Mood
            </p>
            <h2
              id="categories-heading"
              className="mt-1 font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl"
            >
              Meals for every part of your day
            </h2>
          </div>
          <Link
            href="/recipes"
            className="text-sm font-medium text-primary hover:underline"
          >
            View all recipes &rarr;
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_SHOWCASE.map((category, index) => (
            <Link
              key={category.id}
              href="/recipes"
              className={cn(
                "nc-animate-in group relative overflow-hidden rounded-3xl border border-border bg-surface-muted shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                `nc-stagger-${index + 1}`
              )}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <Image
                  src={category.image}
                  alt={category.imageAlt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.07]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
                />
                <div className="absolute right-4 bottom-4 left-4 text-white">
                  <p className="text-[11px] font-medium tracking-wider text-white/80 uppercase">
                    {category.countLabel}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-medium tracking-tight">
                    {category.label}
                  </h3>
                  <p className="mt-0.5 text-xs text-white/85">
                    {category.subtitle}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Recipe Photography Grid */}
      <section aria-labelledby="featured-recipes-heading" className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-secondary uppercase">
              From the Studio Table
            </p>
            <h2
              id="featured-recipes-heading"
              className="mt-1 font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl"
            >
              Featured sample recipes
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Click any dish for an instant nutrition preview.
          </p>
        </div>

        <RecipeShowcaseGrid
          recipes={PLACEHOLDER_RECIPES}
          columnsClassName="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
        />
      </section>

      {/* Editorial Brand Difference + Virtual Kitchen Preview */}
      <section className="grid items-center gap-8 overflow-hidden rounded-[2rem] border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8 lg:grid-cols-12 lg:gap-12 lg:p-10">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl bg-surface-muted lg:col-span-6">
          <Image
            src={HERO_MEDIA.virtualKitchen}
            alt={HERO_MEDIA.virtualKitchenAlt}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute top-4 left-4">
            <Badge variant="glass">Virtual Kitchen · Preview Concept</Badge>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Why NutriCraft Feels Different
            </p>
            <h2 className="font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl sm:leading-tight">
              A calmer, warmer home for everyday cooking and nutrition.
            </h2>
          </div>

          <div className="divide-y divide-border">
            {PILLARS.map((pillar) => (
              <div key={pillar.index} className="flex gap-4 py-4 first:pt-1 last:pb-1">
                <span className="font-display text-lg font-medium text-primary tabular-nums">
                  {pillar.index}
                </span>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground sm:text-base">
                    {pillar.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {pillar.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/kitchen"
              className={buttonStyles({ variant: "secondary", size: "md" })}
            >
              Preview Virtual Kitchen
            </Link>
            <Link
              href="/dashboard"
              className={buttonStyles({ variant: "outline", size: "md" })}
            >
              Open Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Warm Closing CTA */}
      <section className="relative overflow-hidden rounded-[2rem] border border-border bg-[#213328] px-6 py-12 text-center text-[#f6f1e9] shadow-[var(--shadow-elevated)] dark:bg-[#241c17] sm:px-10 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-accent-warm/20 blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-2xl space-y-5">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#e8b34b] uppercase">
            Start Exploring
          </p>
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Step into your kitchen dashboard.
          </h2>
          <p className="text-sm leading-relaxed text-[#dfd5c6] sm:text-base">
            Review sample nutrition snapshots, draft a custom recipe, or preview
            where our interactive kitchen is heading next.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#f6f1e9] px-6 text-sm font-semibold text-[#1c1915] transition-all duration-200 hover:bg-white active:scale-[0.98]"
            >
              Open Dashboard
            </Link>
            <Link
              href="/nutrition"
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/25 bg-white/10 px-6 text-sm font-medium text-white backdrop-blur-xs transition-all duration-200 hover:bg-white/20 active:scale-[0.98]"
            >
              Explore Nutrition
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
