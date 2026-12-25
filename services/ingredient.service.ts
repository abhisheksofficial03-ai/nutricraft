import { getDb } from "@/lib/db";
import { mapIngredientRow } from "@/lib/db/mappers";
import { normalizeIngredientName } from "@/lib/validation/common";
import type { CreateIngredientInput } from "@/lib/validation/recipe";
import type { IngredientDTO } from "@/types/domain";

export async function listIngredients(options?: {
  search?: string;
  category?: string;
  includeInactive?: boolean;
}): Promise<IngredientDTO[]> {
  const db = getDb();
  if (!db) throw new Error("Database is not configured.");

  const search = options?.search?.trim();
  const category = options?.category?.trim();
  const includeInactive = options?.includeInactive === true;

  const rows = await db.orm.public.Ingredient
    .with((q) => (!includeInactive ? q.where({ active: true }) : q))
    .with((q) => (category && category !== "all" ? q.where({ category }) : q))
    .with((q) => (search ? q.where((i) => i.name.ilike(`%${search}%`)) : q))
    .orderBy((i) => i.name.asc())
    .all();

  return rows.map(mapIngredientRow);
}

export async function createIngredient(
  input: CreateIngredientInput
): Promise<
  { ok: true; ingredient: IngredientDTO } | { ok: false; message: string; status: number }
> {
  const db = getDb();
  if (!db) return { ok: false, message: "Database is not configured.", status: 503 };

  const normalizedName = normalizeIngredientName(input.name);
  const existing = await db.orm.public.Ingredient.where({ normalizedName }).first();
  if (existing) {
    return {
      ok: false,
      message: "An ingredient with this name already exists.",
      status: 409,
    };
  }

  const created = await db.orm.public.Ingredient.create({
    name: input.name.trim(),
    normalizedName,
    category: input.category.trim().toLowerCase(),
    defaultUnit: input.defaultUnit,
    active: input.active ?? true,
    iconKey: input.iconKey ?? input.category.trim().toLowerCase(),
    colorHex: input.colorHex ?? "#68b888",
    pricePerUnitCents: input.pricePerUnitCents ?? 60,
    isDemoData: true,
    gramsPerPiece: input.gramsPerPiece ?? null,
    gramsPerCup: input.gramsPerCup ?? null,
    densityGPerMl: input.densityGPerMl ?? null,
    nutritionReferenceAmount: input.nutrition?.referenceAmount ?? null,
    nutritionReferenceUnit: input.nutrition?.referenceUnit ?? null,
    calories: input.nutrition?.calories ?? null,
    proteinGrams: input.nutrition?.proteinGrams ?? null,
    carbsGrams: input.nutrition?.carbsGrams ?? null,
    fatGrams: input.nutrition?.fatGrams ?? null,
    fiberGrams: input.nutrition?.fiberGrams ?? null,
    sugarGrams: input.nutrition?.sugarGrams ?? null,
    sodiumMilligrams: input.nutrition?.sodiumMilligrams ?? null,
    nutritionSource: input.nutrition?.source ?? "Demo Prototype Entry",
    nutritionSourceRef: input.nutrition?.sourceRef ?? null,
    nutritionVerified: input.nutrition?.verified ?? false,
    nutritionVerifiedAt: input.nutrition?.verified ? new Date() : null,
  });

  return { ok: true, ingredient: mapIngredientRow(created) };
}

export async function toggleIngredientActive(
  id: string,
  active: boolean
): Promise<IngredientDTO | null> {
  const db = getDb();
  if (!db) throw new Error("Database is not configured.");

  const updated = await db.orm.public.Ingredient.where({ id }).updateFirst({
    active,
  });
  return updated ? mapIngredientRow(updated) : null;
}
