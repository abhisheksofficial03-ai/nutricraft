import type { Metadata } from "next";
import { LiveDashboard } from "@/components/dashboard/live-dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Live NutriCraft culinary dashboard backed by PostgreSQL recipes, supermarket inventory, nutrition aggregates, and order tracking.",
};

export default function DashboardPage() {
  return <LiveDashboard />;
}
