export type RecipeCategory = "Breakfast" | "Lunch" | "Dinner" | "Snack";

export interface RecipePreview {
  id: string;
  title: string;
  description: string;
  category: RecipeCategory;
  image: string;
  imageAlt: string;
  prepMinutes: number;
  servings: number;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  difficulty: "Easy" | "Moderate";
  featured?: boolean;
  tags: string[];
  updatedLabel: string;
}

export interface CategoryShowcaseItem {
  id: RecipeCategory;
  label: string;
  subtitle: string;
  countLabel: string;
  image: string;
  imageAlt: string;
}

export interface NutritionMetric {
  id: string;
  label: string;
  value: string;
  target: string;
  detail: string;
  percent: number;
  accent?: "primary" | "secondary" | "warm" | "fiber";
}

export interface MacroItem {
  id: "protein" | "carbs" | "fat" | "fiber";
  label: string;
  grams: string;
  targetGrams: string;
  sharePercent: number;
  barClassName: string;
  dotClassName: string;
  note: string;
}

export interface MicronutrientItem {
  id: string;
  name: string;
  amount: string;
  dailyValue: string;
  percent: number;
  sourceHint: string;
}

export interface IngredientRowDraft {
  id: string;
  name: string;
  quantity: string;
  unit: string;
}
