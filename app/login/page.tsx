"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { getHomeRouteForRole } from "@/lib/navigation";
import type { PublicUser } from "@/types/domain";

const DEMO_ACCOUNTS = [
  { label: "Customer", email: "maya@nutricraft.local", desc: "Virtual Kitchen, recipes & orders" },
  { label: "Cook", email: "john@nutricraft.local", desc: "Kitchen queue & cooking actions" },
  { label: "Delivery", email: "sam@nutricraft.local", desc: "Pickup & delivery workflow" },
  { label: "Admin", email: "admin@nutricraft.local", desc: "Users, catalog & assignments" },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { user: PublicUser };
        error?: { message: string };
      };
      if (!res.ok || !json.ok || !json.data?.user) {
        setError(json.error?.message ?? "Sign in failed.");
        return;
      }

      setUser(json.data.user);
      showToast({
        title: `Welcome back, ${json.data.user.name.split(" ")[0]}`,
        description: `Signed in as ${json.data.user.role}.`,
        tone: "success",
      });
      router.push(getHomeRouteForRole(json.data.user.role));
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-8 lg:grid-cols-12 lg:items-start">
      <Card className="nc-animate-in shadow-[var(--shadow-card)] lg:col-span-7">
        <CardHeader className="space-y-2 border-b border-border/70">
          <Badge variant="primary" className="w-fit">
            Local PostgreSQL Auth
          </Badge>
          <CardTitle className="text-3xl">Sign in to NutriCraft</CardTitle>
          <CardDescription>
            Access your Virtual Kitchen, saved recipes, orders, or role portal.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-medium text-foreground">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-2xl border border-border bg-background px-4 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-foreground">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-2xl border border-border bg-background px-4 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
              />
            </div>

            {error ? (
              <p
                role="alert"
                className="rounded-2xl border border-primary/30 bg-primary-soft px-4 py-3 text-xs font-medium text-primary"
              >
                {error}
              </p>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={submitting}
              className="w-full"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              New to NutriCraft?{" "}
              <Link href="/register" className="font-medium text-primary hover:underline">
                Create a customer account
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>

      <Card className="nc-animate-in nc-stagger-1 lg:col-span-5">
        <CardHeader>
          <Badge variant="warm" className="w-fit">
            Development Demo Only
          </Badge>
          <CardTitle className="text-xl">Seeded Role Accounts</CardTitle>
          <CardDescription>
            Click any role below to fill its seeded email, then enter your local
            demo password (`NutriDemo!2026` unless overridden via{" "}
            <code className="text-xs">DEMO_SEED_PASSWORD</code>). All logins go
            through real server-side scrypt verification and PostgreSQL sessions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {DEMO_ACCOUNTS.map((acct) => (
            <button
              key={acct.email}
              type="button"
              onClick={() => {
                setEmail(acct.email);
                setError(null);
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-border bg-surface-muted/50 px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-primary-soft/40 cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-foreground">{acct.label}</p>
                <p className="text-xs text-muted-foreground">{acct.email}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{acct.desc}</p>
              </div>
              <span className="text-xs font-medium text-primary">Fill</span>
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
