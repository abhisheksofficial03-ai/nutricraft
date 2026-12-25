import type {
  IngredientRowDraft,
  MacroItem,
  MicronutrientItem,
  NutritionMetric,
  RecipeCategory,
  RecipePreview,
} from "@/types/recipe";

/**
 * Static placeholder data used solely for Milestone 0.7 frontend skeletons.
 * Replace with real data services in later milestones.
 */

export const RECIPE_CATEGORIES: readonly ("All" | RecipeCategory)[] = [
  "All",
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snack",
] as const;

export const INGREDIENT_UNITS: readonly string[] = [
  "g",
  "kg",
  "ml",
  "L",
  "cup",
  "tbsp",
  "tsp",
  "piece",
  "oz",
] as const;

export const PLACEHOLDER_RECIPES: readonly RecipePreview[] = [
  {
    id: "lemon-herb-quinoa-bowl",
    title: "Lemon Herb Quinoa Bowl",
    description:
      "Warm quinoa layered with roasted chickpeas, crisp cucumber, cherry tomatoes, and fresh parsley dressing.",
    category: "Lunch",
    prepMinutes: 25,
    servings: 2,
    calories: 510,
    proteinGrams: 22,
    tags: ["High Fiber", "Plant-Forward"],
    updatedLabel: "Updated today",
  },
  {
    id: "greek-yogurt-berry-oats",
    title: "Greek Yogurt Berry Oats",
    description:
      "Overnight rolled oats balanced with strained yogurt, mixed berries, chia seeds, and toasted almonds.",
    category: "Breakfast",
    prepMinutes: 10,
    servings: 1,
    calories: 390,
    proteinGrams: 24,
    tags: ["Quick Prep", "Balanced"],
    updatedLabel: "Updated 2 days ago",
  },
  {
    id: "seared-salmon-greens",
    title: "Seared Salmon & Charred Greens",
    description:
      "Pan-seared salmon fillet paired with tenderstem broccoli, baby spinach, and a light citrus glaze.",
    category: "Dinner",
    prepMinutes: 30,
    servings: 2,
    calories: 560,
    proteinGrams: 38,
    tags: ["High Protein", "Omega-3"],
    updatedLabel: "Updated 4 days ago",
  },
  {
    id: "roasted-sweet-potato-tacos",
    title: "Spiced Sweet Potato Tacos",
    description:
      "Corn tortillas filled with roasted sweet potato cubes, black beans, cabbage slaw, and lime crema.",
    category: "Dinner",
    prepMinutes: 35,
    servings: 3,
    calories: 470,
    proteinGrams: 16,
    tags: ["Vegetarian", "Fiber-Rich"],
    updatedLabel: "Updated 1 week ago",
  },
  {
    id: "apple-almond-energy-bites",
    title: "Oat & Almond Energy Bites",
    description:
      "No-bake bites made with rolled oats, almond butter, diced dried apple, and a hint of cinnamon.",
    category: "Snack",
    prepMinutes: 15,
    servings: 6,
    calories: 180,
    proteinGrams: 6,
    tags: ["Make Ahead", "Snack"],
    updatedLabel: "Updated 1 week ago",
  },
  {
    id: "spinach-feta-egg-wrap",
    title: "Spinach & Feta Egg Wrap",
    description:
      "Whole-grain tortilla wrapped around soft-scrambled eggs, wilted spinach, roasted peppers, and crumbled feta.",
    category: "Breakfast",
    prepMinutes: 12,
    servings: 1,
    calories: 420,
    proteinGrams: 27,
    tags: ["High Protein", "Morning"],
    updatedLabel: "Updated 2 weeks ago",
  },
] as const;

export const DASHBOARD_NUTRITION_METRICS: readonly NutritionMetric[] = [
  {
    id: "calories",
    label: "Daily Energy",
    value: "— kcal",
    target: "Target: 2,100 kcal",
    detail: "Tracking connects in a later milestone.",
    percent: 62,
  },
  {
    id: "protein",
    label: "Protein",
    value: "— g",
    target: "Target: 120 g",
    detail: "Placeholder daily protein summary.",
    percent: 68,
  },
  {
    id: "carbs",
    label: "Carbohydrates",
    value: "— g",
    target: "Target: 240 g",
    detail: "Placeholder daily carbohydrate summary.",
    percent: 54,
  },
  {
    id: "fat",
    label: "Healthy Fats",
    value: "— g",
    target: "Target: 70 g",
    detail: "Placeholder daily fat summary.",
    percent: 48,
  },
] as const;

export const NUTRITION_OVERVIEW_METRICS: readonly NutritionMetric[] = [
  {
    id: "avg-calories",
    label: "Avg. Calories / Day",
    value: "— kcal",
    target: "Goal range: 1,950–2,200 kcal",
    detail: "Awaiting live recipe calculations",
    percent: 60,
  },
  {
    id: "protein-ratio",
    label: "Protein Share",
    value: "—%",
    target: "Suggested: 20–30%",
    detail: "Placeholder distribution",
    percent: 26,
  },
  {
    id: "fiber",
    label: "Dietary Fiber",
    value: "— g",
    target: "Reference: 30 g / day",
    detail: "Placeholder fiber estimate",
    percent: 52,
  },
  {
    id: "hydration",
    label: "Hydration",
    value: "— L",
    target: "Reference: 2.5 L / day",
    detail: "Placeholder hydration log",
    percent: 40,
  },
] as const;

export const PLACEHOLDER_MACROS: readonly MacroItem[] = [
  {
    id: "protein",
    label: "Protein",
    grams: "— g",
    targetGrams: "120 g target",
    sharePercent: 28,
    barClassName: "bg-macro-protein",
  },
  {
    id: "carbs",
    label: "Carbohydrates",
    grams: "— g",
    targetGrams: "240 g target",
    sharePercent: 46,
    barClassName: "bg-macro-carbs",
  },
  {
    id: "fat",
    label: "Fat",
    grams: "— g",
    targetGrams: "70 g target",
    sharePercent: 26,
    barClassName: "bg-macro-fat",
  },
] as const;

export const PLACEHOLDER_MICRONUTRIENTS: readonly MicronutrientItem[] = [
  { id: "vit-c", name: "Vitamin C", amount: "— mg", dailyValue: "Ref. 90 mg", percent: 0 },
  { id: "vit-d", name: "Vitamin D", amount: "— mcg", dailyValue: "Ref. 20 mcg", percent: 0 },
  { id: "iron", name: "Iron", amount: "— mg", dailyValue: "Ref. 18 mg", percent: 0 },
  { id: "calcium", name: "Calcium", amount: "— mg", dailyValue: "Ref. 1,000 mg", percent: 0 },
  { id: "potassium", name: "Potassium", amount: "— mg", dailyValue: "Ref. 3,400 mg", percent: 0 },
  { id: "magnesium", name: "Magnesium", amount: "— mg", dailyValue: "Ref. 400 mg", percent: 0 },
] as const;

export const INITIAL_INGREDIENT_ROWS: readonly IngredientRowDraft[] = [
  { id: "ing-1", name: "", quantity: "100", unit: "g" },
  { id: "ing-2", name: "", quantity: "1", unit: "tbsp" },
] as const;
