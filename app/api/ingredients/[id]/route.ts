import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api-response";
import { requireRole } from "@/lib/auth/session";
import { toggleIngredientActive } from "@/services/ingredient.service";

const patchSchema = z.object({ active: z.boolean() });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.response) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        { code: "VALIDATION_ERROR", message: "Provide a valid active boolean." },
        400
      );
    }

    const ingredient = await toggleIngredientActive(id, parsed.data.active);
    if (!ingredient) {
      return apiError({ code: "NOT_FOUND", message: "Ingredient not found." }, 404);
    }
    return apiSuccess({ ingredient });
  } catch {
    return apiError(
      { code: "INGREDIENT_UPDATE_FAILED", message: "Could not update ingredient." },
      500
    );
  }
}
