import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AppHeader, BrandMark } from "@/components/layout/app-header";
import { NAV_ITEMS } from "@/lib/navigation";

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandMark />
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="h-10 w-10 rounded-lg border border-border md:hidden" />
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background text-foreground">
      <Suspense fallback={<HeaderFallback />}>
        <AppHeader />
      </Suspense>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p className="font-medium text-foreground">
            NutriCraft{" "}
            <span className="font-normal text-muted-foreground">
              — Nutrition &amp; recipe customization workspace
            </span>
          </p>
          <p>Frontend shell preview · Static placeholder data</p>
        </div>
      </footer>
    </div>
  );
}
