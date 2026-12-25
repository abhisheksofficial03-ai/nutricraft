import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AppHeader, BrandMark } from "@/components/layout/app-header";
import { ToastProvider } from "@/components/ui/toast";
import { NAV_ITEMS } from "@/lib/navigation";

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandMark />
        <div className="hidden h-11 w-[460px] rounded-full border border-border bg-surface/70 lg:block" />
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-full border border-border bg-surface" />
        </div>
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <div className="flex min-h-full flex-1 flex-col bg-background text-foreground">
        <Suspense fallback={<HeaderFallback />}>
          <AppHeader />
        </Suspense>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {children}
        </main>

        <footer className="mt-16 border-t border-border bg-surface">
          <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="grid gap-10 md:grid-cols-12">
              <div className="space-y-4 md:col-span-5">
                <BrandMark />
                <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                  A warm, thoughtful studio for composing custom recipes,
                  understanding whole-food nutrition, and preparing for an
                  interactive virtual kitchen.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
                <div className="space-y-3">
                  <p className="text-xs font-semibold tracking-[0.14em] text-foreground uppercase">
                    Explore
                  </p>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {NAV_ITEMS.slice(0, 3).map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className="transition-colors hover:text-primary"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-semibold tracking-[0.14em] text-foreground uppercase">
                    Studio
                  </p>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {NAV_ITEMS.slice(3).map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className="transition-colors hover:text-primary"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="col-span-2 space-y-3 sm:col-span-1">
                  <p className="text-xs font-semibold tracking-[0.14em] text-foreground uppercase">
                    Preview Status
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Milestone 0.8 frontend preview. Recipe data, nutrition
                    estimates, and charts use illustrative placeholders.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p>&copy; NutriCraft Culinary Studio. All sample metrics are illustrative.</p>
              <p>Designed for light &amp; dark reading across every screen.</p>
            </div>
          </div>
        </footer>
      </div>
    </ToastProvider>
  );
}
