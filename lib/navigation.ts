export interface NavItem {
  label: string;
  href: string;
  description: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    description: "Overview of your nutrition snapshot and recent recipes.",
  },
  {
    label: "Recipes",
    href: "/recipes",
    description: "Browse, search, and filter customized recipes.",
  },
  {
    label: "Create Recipe",
    href: "/recipes/create",
    description: "Compose ingredients, quantities, and units.",
  },
  {
    label: "Virtual Kitchen",
    href: "/kitchen",
    description: "Reserved workspace for the future 3D kitchen experience.",
  },
  {
    label: "Nutrition",
    href: "/nutrition",
    description: "Macros, micronutrients, and dietary trend placeholders.",
  },
] as const;

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/recipes") {
    return (
      pathname === "/recipes" ||
      (pathname.startsWith("/recipes/") && !pathname.startsWith("/recipes/create"))
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
