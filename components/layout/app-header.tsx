"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";
import { isNavItemActive, NAV_ITEMS, ROLE_NAV_ITEMS } from "@/lib/navigation";

export function BrandMark() {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 rounded-full text-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span
        aria-hidden="true"
        className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[var(--shadow-soft)] transition-transform duration-200 group-hover:scale-105"
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-semibold tracking-tight text-foreground">
          NutriCraft
        </span>
        <span className="hidden text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase sm:block">
          Virtual Kitchen
        </span>
      </span>
    </Link>
  );
}

const ROLE_LABELS = {
  CUSTOMER: "Customer",
  COOK: "Cook",
  DELIVERY_PARTNER: "Delivery",
  ADMIN: "Admin",
} as const;

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const roleNav = user ? ROLE_NAV_ITEMS[user.role] : undefined;
  const baseItems = NAV_ITEMS.filter(
    (item) => item.href !== "/orders" || user?.role === "CUSTOMER" || user?.role === "ADMIN"
  );
  const visibleItems = roleNav ? [...baseItems, roleNav] : baseItems;

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandMark />

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-border bg-surface/90 p-1 shadow-[var(--shadow-soft)] lg:flex"
        >
          {visibleItems.map((item) => {
            const active = isNavItemActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                  active
                    ? "bg-primary text-primary-foreground shadow-[var(--shadow-soft)]"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <div className="flex items-center gap-2 rounded-full border border-border bg-surface py-1 pr-3 pl-1.5 shadow-[var(--shadow-soft)]">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary-soft text-xs font-semibold text-secondary">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[100px] truncate text-xs font-medium text-foreground">
                  {user.name.split(" ")[0]}
                </span>
                <Badge variant="outline" className="hidden px-2 py-0 text-[10px] xl:inline-flex">
                  {ROLE_LABELS[user.role]}
                </Badge>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className={buttonStyles({ variant: "outline", size: "sm" })}
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className={buttonStyles({ variant: "outline", size: "sm" })}
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className={buttonStyles({ variant: "dark", size: "sm" })}
              >
                Get Started
              </Link>
            </div>
          )}

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 lg:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <svg
                aria-hidden="true"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="4" x2="20" y1="7" y2="7" />
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="17" y2="17" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="nc-fade-in border-t border-border bg-surface px-4 py-4 shadow-[var(--shadow-card)] lg:hidden"
        >
          <ul className="mx-auto max-w-2xl space-y-1">
            {visibleItems.map((item) => {
              const active = isNavItemActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                      active
                        ? "bg-primary-soft text-primary"
                        : "text-foreground hover:bg-surface-muted"
                    )}
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "text-xs",
                        active ? "text-primary" : "text-muted-foreground"
                      )}
                    >
                      &rarr;
                    </span>
                  </Link>
                </li>
              );
            })}
            <li className="border-t border-border pt-3 mt-2">
              {user ? (
                <div className="flex items-center justify-between gap-3 px-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {user.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {ROLE_LABELS[user.role]} · {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className={buttonStyles({ variant: "outline", size: "sm" })}
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className={buttonStyles({
                      variant: "outline",
                      size: "sm",
                      className: "flex-1",
                    })}
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className={buttonStyles({
                      variant: "primary",
                      size: "sm",
                      className: "flex-1",
                    })}
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
