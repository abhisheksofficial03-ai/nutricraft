import type {
  IngredientDTO,
  MeasurementUnit,
  NutritionBreakdown,
  RecipeNutritionResult,
} from "@/types/domain";

const MASS_TO_GRAMS: Partial<Record<MeasurementUnit, number>> = {
  g: 1,
  kg: 1000,
  oz: 28.3495,
};

const VOLUME_TO_ML: Partial<Record<MeasurementUnit, number>> = {
  ml: 1,
  l: 1000,
  cup: 240,
  tbsp: 15,
  tsp: 5,
};

/**
 * Deterministic unit converter matching NutriCraft's documented rules.
 * Never fabricates unknown densities; returns `null` when conversion cannot be verified.
 */
export function convertToReferenceAmount(
  quantity: number,
  fromUnit: MeasurementUnit,
  ingredient: Pick<
    IngredientDTO,
    "nutritionReferenceUnit" | "gramsPerPiece" | "gramsPerCup" | "densityGPerMl"
  >
): number | null {
  const refUnit = ingredient.nutritionReferenceUnit;
  if (!refUnit || !Number.isFinite(quantity) || quantity < 0) return null;

  if (fromUnit === refUnit) return quantity;

  // Mass <-> Mass
  if (fromUnit in MASS_TO_GRAMS && refUnit in MASS_TO_GRAMS) {
    const grams = quantity * MASS_TO_GRAMS[fromUnit]!;
    return grams / MASS_TO_GRAMS[refUnit]!;
  }

  // Volume <-> Volume
  if (fromUnit in VOLUME_TO_ML && refUnit in VOLUME_TO_ML) {
    const ml = quantity * VOLUME_TO_ML[fromUnit]!;
    return ml / VOLUME_TO_ML[refUnit]!;
  }

  // Volume -> Mass (using cup override or density)
  if (fromUnit in VOLUME_TO_ML && refUnit in MASS_TO_GRAMS) {
    let grams: number | null = null;
    if (fromUnit === "cup" && ingredient.gramsPerCup !== null) {
      grams = quantity * ingredient.gramsPerCup;
    } else if (ingredient.densityGPerMl !== null) {
      const ml = quantity * VOLUME_TO_ML[fromUnit]!;
      grams = ml * ingredient.densityGPerMl;
    } else {
      // Fall back to water density only for tbsp/tsp/ml? No — stay honest: return null if unverified.
      grams = null;
    }
    return grams === null ? null : grams / MASS_TO_GRAMS[refUnit]!;
  }

  // Piece -> Mass
  if (fromUnit === "piece" && refUnit in MASS_TO_GRAMS) {
    if (ingredient.gramsPerPiece === null) return null;
    const grams = quantity * ingredient.gramsPerPiece;
    return grams / MASS_TO_GRAMS[refUnit]!;
  }

  // Piece -> Volume (requires both gramsPerPiece & density)
  if (fromUnit === "piece" && refUnit in VOLUME_TO_ML) {
    if (ingredient.gramsPerPiece === null || ingredient.densityGPerMl === null) {
      return null;
    }
    const ml = (quantity * ingredient.gramsPerPiece) / ingredient.densityGPerMl;
    return ml / VOLUME_TO_ML[refUnit]!;
  }

  // Mass -> Volume
  if (fromUnit in MASS_TO_GRAMS && refUnit in VOLUME_TO_ML) {
    if (ingredient.densityGPerMl === null) return null;
    const ml = (quantity * MASS_TO_GRAMS[fromUnit]!) / ingredient.densityGPerMl;
    return ml / VOLUME_TO_ML[refUnit]!;
  }

  return null;
}

function round(val: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

function addNullable(
  acc: number | null,
  delta: number | null,
  hadAnyKnown: { value: boolean }
): number | null {
  if (delta === null) return acc;
  hadAnyKnown.value = true;
  return (acc ?? 0) + delta;
}

export interface NutritionInputItem {
  ingredient: IngredientDTO;
  quantity: number;
  unit: MeasurementUnit;
}

/**
 * Computes deterministic total and per-serving nutrition for a list of recipe ingredients.
 * - Unknown ingredient nutrient values remain `null` and flag `isComplete: false`.
 * - Estimated demo cost scales proportionally to reference quantity (per 100g/100ml or per piece).
 */
export function calculateRecipeNutrition(
  items: readonly NutritionInputItem[],
  servings: number
): RecipeNutritionResult {
  const safeServings = Number.isFinite(servings) && servings > 0 ? servings : 1;

  const missingIngredients: RecipeNutritionResult["missingIngredients"] = [];
  const breakdown: RecipeNutritionResult["breakdown"] = [];

  let calories: number | null = null;
  let proteinGrams: number | null = null;
  let carbsGrams: number | null = null;
  let fatGrams: number | null = null;
  let fiberGrams: number | null = null;
  let sugarGrams: number | null = null;
  let sodiumMilligrams: number | null = null;
  let estimatedPriceCents = 0;

  const knownCal = { value: false };
  const knownPro = { value: false };
  const knownCarb = { value: false };
  const knownFat = { value: false };
  const knownFiber = { value: false };
  const knownSugar = { value: false };
  const knownSodium = { value: false };

  let isComplete = items.length > 0;

  for (const item of items) {
    const { ingredient, quantity, unit } = item;
    const refAmount = ingredient.nutritionReferenceAmount;

    if (!refAmount || !ingredient.nutritionReferenceUnit) {
      isComplete = false;
      missingIngredients.push({
        ingredientId: ingredient.id,
        name: ingredient.name,
        reason: "Missing nutrition reference profile",
      });
      breakdown.push({
        ingredientId: ingredient.id,
        name: ingredient.name,
        quantity,
        unit,
        convertedGramsOrRef: null,
        calories: null,
        proteinGrams: null,
        carbsGrams: null,
        fatGrams: null,
        estimatedCostCents: ingredient.pricePerUnitCents,
      });
      estimatedPriceCents += ingredient.pricePerUnitCents;
      continue;
    }

    const converted = convertToReferenceAmount(quantity, unit, ingredient);
    if (converted === null) {
      isComplete = false;
      missingIngredients.push({
        ingredientId: ingredient.id,
        name: ingredient.name,
        reason: `No verified conversion from ${unit} to ${ingredient.nutritionReferenceUnit}`,
      });
      breakdown.push({
        ingredientId: ingredient.id,
        name: ingredient.name,
        quantity,
        unit,
        convertedGramsOrRef: null,
        calories: null,
        proteinGrams: null,
        carbsGrams: null,
        fatGrams: null,
        estimatedCostCents: ingredient.pricePerUnitCents,
      });
      estimatedPriceCents += ingredient.pricePerUnitCents;
      continue;
    }

    const factor = converted / refAmount;
    const itemCost = Math.max(10, Math.round(ingredient.pricePerUnitCents * factor));
    estimatedPriceCents += itemCost;

    const c = ingredient.calories !== null ? ingredient.calories * factor : null;
    const p =
      ingredient.proteinGrams !== null ? ingredient.proteinGrams * factor : null;
    const cb =
      ingredient.carbsGrams !== null ? ingredient.carbsGrams * factor : null;
    const f = ingredient.fatGrams !== null ? ingredient.fatGrams * factor : null;
    const fb =
      ingredient.fiberGrams !== null ? ingredient.fiberGrams * factor : null;
    const sg =
      ingredient.sugarGrams !== null ? ingredient.sugarGrams * factor : null;
    const na =
      ingredient.sodiumMilligrams !== null
        ? ingredient.sodiumMilligrams * factor
        : null;

    if (
      c === null ||
      p === null ||
      cb === null ||
      f === null ||
      fb === null ||
      sg === null ||
      na === null
    ) {
      isComplete = false;
      missingIngredients.push({
        ingredientId: ingredient.id,
        name: ingredient.name,
        reason: "One or more nutrient values are unknown (NULL)",
      });
    }

    calories = addNullable(calories, c, knownCal);
    proteinGrams = addNullable(proteinGrams, p, knownPro);
    carbsGrams = addNullable(carbsGrams, cb, knownCarb);
    fatGrams = addNullable(fatGrams, f, knownFat);
    fiberGrams = addNullable(fiberGrams, fb, knownFiber);
    sugarGrams = addNullable(sugarGrams, sg, knownSugar);
    sodiumMilligrams = addNullable(sodiumMilligrams, na, knownSodium);

    breakdown.push({
      ingredientId: ingredient.id,
      name: ingredient.name,
      quantity,
      unit,
      convertedGramsOrRef: round(converted, 1),
      calories: c !== null ? round(c, 0) : null,
      proteinGrams: p !== null ? round(p, 1) : null,
      carbsGrams: cb !== null ? round(cb, 1) : null,
      fatGrams: f !== null ? round(f, 1) : null,
      estimatedCostCents: itemCost,
    });
  }

  const total: NutritionBreakdown = {
    calories: knownCal.value && calories !== null ? round(calories, 0) : null,
    proteinGrams:
      knownPro.value && proteinGrams !== null ? round(proteinGrams, 1) : null,
    carbsGrams:
      knownCarb.value && carbsGrams !== null ? round(carbsGrams, 1) : null,
    fatGrams: knownFat.value && fatGrams !== null ? round(fatGrams, 1) : null,
    fiberGrams:
      knownFiber.value && fiberGrams !== null ? round(fiberGrams, 1) : null,
    sugarGrams:
      knownSugar.value && sugarGrams !== null ? round(sugarGrams, 1) : null,
    sodiumMilligrams:
      knownSodium.value && sodiumMilligrams !== null
        ? round(sodiumMilligrams, 0)
        : null,
  };

  const perServing: NutritionBreakdown = {
    calories: total.calories !== null ? round(total.calories / safeServings, 0) : null,
    proteinGrams:
      total.proteinGrams !== null ? round(total.proteinGrams / safeServings, 1) : null,
    carbsGrams:
      total.carbsGrams !== null ? round(total.carbsGrams / safeServings, 1) : null,
    fatGrams:
      total.fatGrams !== null ? round(total.fatGrams / safeServings, 1) : null,
    fiberGrams:
      total.fiberGrams !== null ? round(total.fiberGrams / safeServings, 1) : null,
    sugarGrams:
      total.sugarGrams !== null ? round(total.sugarGrams / safeServings, 1) : null,
    sodiumMilligrams:
      total.sodiumMilligrams !== null
        ? round(total.sodiumMilligrams / safeServings, 0)
        : null,
  };

  return {
    total,
    perServing,
    servings: safeServings,
    isComplete,
    missingIngredients,
    estimatedPriceCents,
    breakdown,
  };
}
