import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentUser, requireAuth } from "@/lib/auth/session";
import { createRecipeInputSchema } from "@/lib/validation/recipe";
import { createRecipe, listRecipes } from "@/services/recipe.service";

export async function GET(request: Request) {
  try {
    const viewer = await getCurrentUser();
    const url = new URL(request.url);
    const category = url.searchParams.get("category") ?? undefined;
    const search = url.searchParams.get("search") ?? undefined;
    const mineOnly = url.searchParams.get("mine") === "true";

    const recipes = await listRecipes({ viewer, category, search, mineOnly });
    return apiSuccess({ recipes });
  } catch {
    return apiError(
      { code: "RECIPES_FETCH_FAILED", message: "Could not load recipes." },
      500
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createRecipeInputSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid recipe payload.",
        },
        400
      );
    }

    const result = await createRecipe(parsed.data, auth.user);
    if (!result.ok) {
      return apiError({ code: "CREATE_FAILED", message: result.message }, result.status);
    }

    return apiSuccess({ recipe: result.recipe }, 201);
  } catch {
    return apiError(
      { code: "RECIPE_CREATE_FAILED", message: "Could not save recipe." },
      500
    );
  }
}
