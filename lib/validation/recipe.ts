import { z } from "zod";
import {
  measurementUnitSchema,
  optionalNutrientValueSchema,
  positiveDecimalSchema,
  recipeCategorySchema,
  recipeDifficultySchema,
  slugSchema,
} from "@/lib/validation/common";

export const nutritionProfileInputSchema = z.object({
  referenceAmount: positiveDecimalSchema.nullable().optional(),
  referenceUnit: measurementUnitSchema.nullable().optional(),
  calories: optionalNutrientValueSchema,
  proteinGrams: optionalNutrientValueSchema,
  carbsGrams: optionalNutrientValueSchema,
  fatGrams: optionalNutrientValueSchema,
  fiberGrams: optionalNutrientValueSchema,
  sugarGrams: optionalNutrientValueSchema,
  sodiumMilligrams: optionalNutrientValueSchema,
  source: z.string().trim().min(1).max(120).nullable().optional(),
  sourceRef: z.string().trim().min(1).max(160).nullable().optional(),
  verified: z.boolean().optional(),
});

export const createIngredientInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(60).default("pantry"),
  defaultUnit: measurementUnitSchema,
  active: z.boolean().optional(),
  iconKey: z.string().trim().max(60).nullable().optional(),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a 6-digit hex code.")
    .optional(),
  pricePerUnitCents: z.number().int().min(0).max(100_000).optional(),
  gramsPerPiece: positiveDecimalSchema.nullable().optional(),
  gramsPerCup: positiveDecimalSchema.nullable().optional(),
  densityGPerMl: positiveDecimalSchema.nullable().optional(),
  nutrition: nutritionProfileInputSchema.optional(),
});

export const updateIngredientInputSchema = createIngredientInputSchema.partial();

export const recipeIngredientInputSchema = z.object({
  ingredientId: z.string().uuid("Select a valid ingredient."),
  quantity: positiveDecimalSchema,
  unit: measurementUnitSchema,
  displayOrder: z.number().int().min(0),
  preparationNote: z.string().trim().max(200).nullable().optional(),
});

export const recipeStepInputSchema = z.object({
  stepNumber: z.number().int().min(1),
  instructions: z.string().trim().min(1).max(2000),
  durationMinutes: z.number().int().min(1).max(1440).nullable().optional(),
});

export const createRecipeInputSchema = z.object({
  title: z.string().trim().min(2, "Recipe title must be at least 2 characters.").max(140),
  slug: slugSchema.optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  servings: z.number().int().min(1).max(50),
  prepMinutes: z.number().int().min(0).max(1440),
  cookMinutes: z.number().int().min(0).max(1440).nullable().optional(),
  difficulty: recipeDifficultySchema,
  category: recipeCategorySchema,
  isPublic: z.boolean().optional(),
  imagePath: z
    .string()
    .trim()
    .max(300)
    .refine(
      (value) =>
        value.startsWith("/") ||
        value.startsWith("https://") ||
        value.startsWith("http://"),
      "Image path must be a relative path or HTTP(S) URL."
    )
    .nullable()
    .optional(),
  ingredients: z.array(recipeIngredientInputSchema).min(1, "Add at least one ingredient."),
  steps: z.array(recipeStepInputSchema).optional(),
});

export const updateRecipeInputSchema = createRecipeInputSchema.partial();

export type CreateIngredientInput = z.infer<typeof createIngredientInputSchema>;
export type CreateRecipeInput = z.infer<typeof createRecipeInputSchema>;
export type UpdateRecipeInput = z.infer<typeof updateRecipeInputSchema>;
export type NutritionProfileInput = z.infer<typeof nutritionProfileInputSchema>;
