export type RecipeCategory = "Breakfast" | "Lunch" | "Dinner" | "Snack";

export interface RecipePreview {
  id: string;
  title: string;
  description: string;
  category: RecipeCategory;
  prepMinutes: number;
  servings: number;
  calories: number;
  proteinGrams: number;
  tags: string[];
  updatedLabel: string;
}

export interface NutritionMetric {
  id: string;
  label: string;
  value: string;
  target: string;
  detail: string;
  percent?: number;
}

export interface MacroItem {
  id: "protein" | "carbs" | "fat";
  label: string;
  grams: string;
  targetGrams: string;
  sharePercent: number;
  barClassName: string;
}

export interface MicronutrientItem {
  id: string;
  name: string;
  amount: string;
  dailyValue: string;
  percent: number;
}

export interface IngredientRowDraft {
  id: string;
  name: string;
  quantity: string;
  unit: string;
}
