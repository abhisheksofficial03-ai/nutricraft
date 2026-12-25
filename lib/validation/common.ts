import { z } from "zod";

/**
 * Shared Zod primitives aligned with the PostgreSQL contract in prisma/contract.prisma.
 */

export const measurementUnitSchema = z.enum([
  "g",
  "kg",
  "ml",
  "l",
  "cup",
  "tbsp",
  "tsp",
  "piece",
  "oz",
]);

export const recipeCategorySchema = z.enum([
  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "dessert",
  "beverage",
]);

export const recipeDifficultySchema = z.enum([
  "easy",
  "moderate",
  "challenging",
]);

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain lowercase letters, numbers, and single hyphens only."
  );

/**
 * Decimal-safe positive quantity string or finite number.
 * Preserves precision when serialized to PostgreSQL DECIMAL columns.
 */
export const positiveDecimalSchema = z
  .union([z.string().trim(), z.number()])
  .refine((val) => {
    const num = typeof val === "number" ? val : Number(val);
    return Number.isFinite(num) && num > 0;
  }, "Must be a positive number.")
  .transform((val) => String(val));

/**
 * Nullable/optional non-negative nutrition value.
 * Unknown values MUST remain `null` or `undefined` — never default to `0`.
 */
export const optionalNutrientValueSchema = z
  .union([z.string().trim(), z.number()])
  .refine((val) => {
    const num = typeof val === "number" ? val : Number(val);
    return Number.isFinite(num) && num >= 0;
  }, "Nutrient values must be non-negative numbers.")
  .transform((val) => String(val))
  .nullable()
  .optional();

export function normalizeIngredientName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}
