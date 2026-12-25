import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentUser, requireRole } from "@/lib/auth/session";
import { createIngredientInputSchema } from "@/lib/validation/recipe";
import { createIngredient, listIngredients } from "@/services/ingredient.service";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const search = url.searchParams.get("search") ?? undefined;
    const category = url.searchParams.get("category") ?? undefined;
    const wantsInactive = url.searchParams.get("includeInactive") === "true";

    const viewer = wantsInactive ? await getCurrentUser() : null;
    const includeInactive = wantsInactive && viewer?.role === "ADMIN";

    const ingredients = await listIngredients({ search, category, includeInactive });
    return apiSuccess({ ingredients });
  } catch {
    return apiError(
      { code: "INGREDIENTS_FETCH_FAILED", message: "Could not load ingredients." },
      500
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createIngredientInputSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid ingredient payload.",
        },
        400
      );
    }

    const result = await createIngredient(parsed.data);
    if (!result.ok) {
      return apiError({ code: "CREATE_FAILED", message: result.message }, result.status);
    }

    return apiSuccess({ ingredient: result.ingredient }, 201);
  } catch {
    return apiError(
      { code: "INGREDIENT_CREATE_FAILED", message: "Could not create ingredient." },
      500
    );
  }
}
