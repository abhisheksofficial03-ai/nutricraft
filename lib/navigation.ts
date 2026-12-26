import type { UserRole } from "@/types/domain";

export interface NavItem {
  label: string;
  href: string;
  description: string;
  roles?: readonly UserRole[];
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    description: "Overview of your nutrition snapshot and recent recipes.",
  },
  {
    label: "Supermarket",
    href: "/supermarket",
    description: "Browse 70+ Indian and international ingredients and stock your pantry.",
  },
  {
    label: "Virtual Kitchen",
    href: "/kitchen",
    description: "Interactive 3D kitchen for building recipes with live nutrition.",
  },
  {
    label: "Recipes",
    href: "/recipes",
    description: "Browse, search, customize, and order database-backed recipes.",
  },
  {
    label: "Orders",
    href: "/orders",
    description: "Track live order status, timeline events, and simulated payments.",
  },
  {
    label: "Nutrition",
    href: "/nutrition",
    description: "Macro balance, micronutrients, and reference guides.",
  },
] as const;

export const ROLE_NAV_ITEMS: Partial<Record<UserRole, NavItem>> = {
  COOK: {
    label: "Kitchen Queue",
    href: "/cook",
    description: "Manage incoming orders, cooking stages, and dispatch.",
    roles: ["COOK", "ADMIN"],
  },
  DELIVERY_PARTNER: {
    label: "Deliveries",
    href: "/delivery",
    description: "Accept pickup assignments and update delivery milestones.",
    roles: ["DELIVERY_PARTNER", "ADMIN"],
  },
  ADMIN: {
    label: "Admin",
    href: "/admin",
    description: "Monitor users, ingredients, recipes, orders, and assignments.",
    roles: ["ADMIN"],
  },
};

export function getHomeRouteForRole(role: UserRole): string {
  switch (role) {
    case "COOK":
      return "/cook";
    case "DELIVERY_PARTNER":
      return "/delivery";
    case "ADMIN":
      return "/admin";
    default:
      return "/dashboard";
  }
}

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/recipes") {
    return (
      pathname === "/recipes" ||
      (pathname.startsWith("/recipes/") && !pathname.startsWith("/recipes/create"))
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
