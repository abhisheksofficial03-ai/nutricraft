import { apiError, apiSuccess } from "@/lib/api-response";
import { requireRole, toPublicUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { mapIngredientRow, mapOrderRow, mapRecipeRow } from "@/lib/db/mappers";

export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (auth.response) return auth.response;

  try {
    const db = getDb();
    if (!db) {
      return apiError({ code: "DB_UNAVAILABLE", message: "Database unavailable." }, 503);
    }

    const [users, ingredients, recipes, orders] = await Promise.all([
      db.orm.public.User.orderBy((u) => u.createdAt.asc()).all(),
      db.orm.public.Ingredient.orderBy((i) => i.name.asc()).all(),
      db.orm.public.Recipe
        .include("owner", (u) => u.select("name"))
        .include("ingredients", (ri) =>
          ri.include("ingredient").orderBy((x) => x.displayOrder.asc())
        )
        .include("steps", (s) => s.orderBy((x) => x.stepNumber.asc()))
        .orderBy((r) => r.createdAt.desc())
        .all(),
      db.orm.public.Order
        .include("customer", (u) => u.select("name", "email"))
        .include("cook", (u) => u.select("name"))
        .include("deliveryPartner", (u) => u.select("name"))
        .include("events", (e) => e.orderBy((x) => x.createdAt.asc()))
        .include("payment")
        .include("delivery", (d) =>
          d.include("deliveryPartner", (u) => u.select("name"))
        )
        .orderBy((o) => o.createdAt.desc())
        .all(),
    ]);

    const publicUsers = users.map(toPublicUser);
    const mappedOrders = orders.map(mapOrderRow);

    const stats = {
      totalUsers: publicUsers.length,
      customers: publicUsers.filter((u) => u.role === "CUSTOMER").length,
      cooks: publicUsers.filter((u) => u.role === "COOK").length,
      deliveryPartners: publicUsers.filter((u) => u.role === "DELIVERY_PARTNER").length,
      totalIngredients: ingredients.length,
      activeIngredients: ingredients.filter((i) => i.active).length,
      totalRecipes: recipes.length,
      totalOrders: mappedOrders.length,
      activeOrders: mappedOrders.filter(
        (o) => !["COMPLETED", "CANCELLED"].includes(o.status)
      ).length,
      paidOrders: mappedOrders.filter(
        (o) => o.payment?.status === "PAID" || o.payment?.status === "COLLECTED"
      ).length,
      simulatedRevenueCents: mappedOrders
        .filter((o) => o.payment?.status === "PAID" || o.payment?.status === "COLLECTED")
        .reduce((sum, o) => sum + o.totalCents, 0),
    };

    return apiSuccess({
      stats,
      users: publicUsers,
      ingredients: ingredients.map(mapIngredientRow),
      recipes: recipes.map(mapRecipeRow),
      orders: mappedOrders,
    });
  } catch {
    return apiError(
      { code: "ADMIN_OVERVIEW_FAILED", message: "Could not load admin overview." },
      500
    );
  }
}
