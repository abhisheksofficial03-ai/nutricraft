import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentUser, requireAuth } from "@/lib/auth/session";
import { updateRecipeInputSchema } from "@/lib/validation/recipe";
import { deleteRecipe, getRecipeById, updateRecipe } from "@/services/recipe.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const viewer = await getCurrentUser();
    const recipe = await getRecipeById(id, viewer);
    if (!recipe) {
      return apiError({ code: "NOT_FOUND", message: "Recipe not found." }, 404);
    }
    return apiSuccess({ recipe });
  } catch {
    return apiError(
      { code: "RECIPE_FETCH_FAILED", message: "Could not load recipe." },
      500
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateRecipeInputSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid recipe update payload.",
        },
        400
      );
    }

    const result = await updateRecipe(id, parsed.data, auth.user);
    if (!result.ok) {
      return apiError({ code: "UPDATE_FAILED", message: result.message }, result.status);
    }
    return apiSuccess({ recipe: result.recipe });
  } catch {
    return apiError(
      { code: "RECIPE_UPDATE_FAILED", message: "Could not update recipe." },
      500
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const result = await deleteRecipe(id, auth.user);
    if (!result.ok) {
      return apiError({ code: "DELETE_FAILED", message: result.message }, result.status);
    }
    return apiSuccess({ deleted: true });
  } catch {
    return apiError(
      { code: "RECIPE_DELETE_FAILED", message: "Could not delete recipe." },
      500
    );
  }
}
