import { z } from "zod";
import {
  measurementUnitSchema,
  optionalNutrientValueSchema,
  positiveDecimalSchema,
  recipeCategorySchema,
  recipeDifficultySchema,
  slugSchema,
} from "@/lib/validation/common";

/**
 * Validation schemas prepared for future Recipe & Ingredient API milestones.
 * Kept strict and explicit so unknown nutritional fields stay null instead of 0.
 */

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
  defaultUnit: measurementUnitSchema,
  nutrition: nutritionProfileInputSchema.optional(),
});

export const recipeIngredientInputSchema = z.object({
  ingredientId: z.string().trim().min(1),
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
  title: z.string().trim().min(2).max(140),
  slug: slugSchema,
  description: z.string().trim().max(1000).nullable().optional(),
  servings: z.number().int().min(1).max(100),
  prepMinutes: z.number().int().min(0).max(1440),
  cookMinutes: z.number().int().min(0).max(1440).nullable().optional(),
  difficulty: recipeDifficultySchema,
  category: recipeCategorySchema,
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
  ingredients: z.array(recipeIngredientInputSchema).min(1),
  steps: z.array(recipeStepInputSchema).optional(),
});

export type CreateIngredientInput = z.infer<typeof createIngredientInputSchema>;
export type CreateRecipeInput = z.infer<typeof createRecipeInputSchema>;
export type NutritionProfileInput = z.infer<typeof nutritionProfileInputSchema>;
