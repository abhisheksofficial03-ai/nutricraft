import type { CreateIngredientInput } from "@/lib/validation/recipe";

/**
 * Repository contract for future PostgreSQL-backed Ingredient data access.
 *
 * Duplicate prevention relies on `normalizedName` (unique index in PostgreSQL).
 * Unknown nutrient values stay `null` and must never be coerced to `0`.
 */

export interface IngredientRecord {
  id: string;
  name: string;
  normalizedName: string;
  defaultUnit: string;
  nutritionReferenceAmount: string | null;
  nutritionReferenceUnit: string | null;
  calories: string | null;
  proteinGrams: string | null;
  carbsGrams: string | null;
  fatGrams: string | null;
  fiberGrams: string | null;
  sugarGrams: string | null;
  sodiumMilligrams: string | null;
  nutritionSource: string | null;
  nutritionSourceRef: string | null;
  nutritionVerified: boolean;
  nutritionVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IngredientRepository {
  findByNormalizedName(normalizedName: string): Promise<IngredientRecord | null>;
  search(query: string, limit?: number): Promise<IngredientRecord[]>;
  create(input: CreateIngredientInput): Promise<IngredientRecord>;
}
