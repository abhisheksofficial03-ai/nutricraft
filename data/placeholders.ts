import type {
  CategoryShowcaseItem,
  IngredientRowDraft,
  MacroItem,
  MicronutrientItem,
  NutritionMetric,
  RecipeCategory,
  RecipePreview,
} from "@/types/recipe";

/**
 * Static frontend placeholder data for NutriCraft Milestone 0.8.
 * Every image maps 1:1 to a bespoke editorial photograph in /public/images/.
 * All nutrition values and recipes are illustrative previews (no backend connected).
 */

export const HERO_MEDIA = {
  homeHero: "/images/nutrition-harvest.jpg",
  homeHeroAlt:
    "Overhead editorial flat-lay of fresh whole ingredients including halved avocados, heirloom tomatoes, blueberries, almonds, rolled oats, baby spinach, citrus slices, and fresh salmon on warm cream linen",
  virtualKitchen: "/images/virtual-kitchen.jpg",
  virtualKitchenAlt:
    "Sunlit modern oak and limestone kitchen countertop arranged with matte ceramic prep bowls, fresh vegetables, halved lemons, potted basil and rosemary, and brass herb shears",
  nutritionHarvest: "/images/nutrition-harvest.jpg",
  nutritionHarvestAlt:
    "Whole-food ingredient composition featuring avocados, heirloom tomatoes, blueberries, almonds, rolled oats, spinach, blood orange, lemon, and salmon",
} as const;

export const RECIPE_CATEGORIES: readonly ("All" | RecipeCategory)[] = [
  "All",
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snack",
] as const;

export const CATEGORY_SHOWCASE: readonly CategoryShowcaseItem[] = [
  {
    id: "Breakfast",
    label: "Breakfast",
    subtitle: "Bright morning bowls & savory wraps",
    countLabel: "2 sample dishes",
    image: "/images/recipe-berry-oats.jpg",
    imageAlt: "Greek yogurt berry oats topped with fresh berries and toasted almonds",
  },
  {
    id: "Lunch",
    label: "Lunch",
    subtitle: "Vibrant grain bowls for steady energy",
    countLabel: "1 sample dish",
    image: "/images/recipe-quinoa-bowl.jpg",
    imageAlt: "Lemon herb quinoa bowl with roasted chickpeas and cherry tomatoes",
  },
  {
    id: "Dinner",
    label: "Dinner",
    subtitle: "Warm skillet plates & charred greens",
    countLabel: "1 sample dish",
    image: "/images/recipe-salmon-greens.jpg",
    imageAlt: "Crispy-skin seared salmon fillet with charred tenderstem broccoli",
  },
  {
    id: "Snack",
    label: "Pantry & Harvest",
    subtitle: "Whole ingredients for easy pairings",
    countLabel: "Coming soon",
    image: "/images/nutrition-harvest.jpg",
    imageAlt: "Fresh whole ingredients including berries, avocados, almonds, and citrus",
  },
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

export const QUICK_INGREDIENT_SUGGESTIONS: readonly string[] = [
  "Rolled oats",
  "Baby spinach",
  "Chickpeas",
  "Avocado",
  "Extra-virgin olive oil",
  "Greek yogurt",
] as const;

export const PLACEHOLDER_RECIPES: readonly RecipePreview[] = [
  {
    id: "lemon-herb-quinoa-bowl",
    title: "Lemon Herb Quinoa Bowl",
    description:
      "Warm fluffy quinoa layered with crispy roasted chickpeas, cucumber ribbons, halved cherry tomatoes, flat-leaf parsley, and charred lemon.",
    category: "Lunch",
    image: "/images/recipe-quinoa-bowl.jpg",
    imageAlt:
      "Lemon herb quinoa bowl with roasted chickpeas, cherry tomatoes, cucumber ribbons, parsley, and charred lemon wedge",
    prepMinutes: 25,
    servings: 2,
    calories: 510,
    proteinGrams: 22,
    carbsGrams: 58,
    fatGrams: 19,
    difficulty: "Easy",
    featured: true,
    tags: ["High Fiber", "Plant-Forward"],
    updatedLabel: "Updated today",
  },
  {
    id: "greek-yogurt-berry-oats",
    title: "Greek Yogurt Berry Oats",
    description:
      "Creamy rolled oats swirled with thick Greek yogurt, glistening blackberries, raspberries, blueberries, chia seeds, toasted almonds, and honey.",
    category: "Breakfast",
    image: "/images/recipe-berry-oats.jpg",
    imageAlt:
      "Creamy Greek yogurt berry oats with blackberries, raspberries, blueberries, chia seeds, toasted almonds, and honey",
    prepMinutes: 10,
    servings: 1,
    calories: 390,
    proteinGrams: 24,
    carbsGrams: 46,
    fatGrams: 12,
    difficulty: "Easy",
    tags: ["Quick Prep", "Balanced"],
    updatedLabel: "Updated 2 days ago",
  },
  {
    id: "seared-salmon-greens",
    title: "Seared Salmon & Charred Greens",
    description:
      "Golden crispy-skin pan-seared salmon fillet plated with charred tenderstem broccoli, glossy wilted spinach, lemon slices, and fresh dill.",
    category: "Dinner",
    image: "/images/recipe-salmon-greens.jpg",
    imageAlt:
      "Pan-seared salmon fillet with crispy skin, charred tenderstem broccoli, wilted spinach, fresh dill, and lemon slices",
    prepMinutes: 30,
    servings: 2,
    calories: 560,
    proteinGrams: 38,
    carbsGrams: 18,
    fatGrams: 34,
    difficulty: "Moderate",
    tags: ["High Protein", "Omega-3"],
    updatedLabel: "Updated 4 days ago",
  },
  {
    id: "spinach-feta-egg-wrap",
    title: "Spinach & Feta Egg Wrap",
    description:
      "Toasted golden whole-grain wrap sliced to reveal fluffy herb-flecked eggs, wilted spinach, roasted red pepper strips, and crumbled feta.",
    category: "Breakfast",
    image: "/images/recipe-egg-wrap.jpg",
    imageAlt:
      "Toasted whole-grain tortilla wrap sliced diagonally showing fluffy scrambled eggs, wilted spinach, roasted red pepper, and feta",
    prepMinutes: 12,
    servings: 1,
    calories: 420,
    proteinGrams: 27,
    carbsGrams: 34,
    fatGrams: 19,
    difficulty: "Easy",
    tags: ["High Protein", "Morning"],
    updatedLabel: "Updated 1 week ago",
  },
] as const;

export const DASHBOARD_NUTRITION_METRICS: readonly NutritionMetric[] = [
  {
    id: "calories",
    label: "Daily Energy",
    value: "— kcal",
    target: "Sample goal: 2,100 kcal",
    detail: "Placeholder preview — live tracking arrives later.",
    percent: 64,
    accent: "primary",
  },
  {
    id: "protein",
    label: "Protein",
    value: "— g",
    target: "Sample goal: 120 g",
    detail: "Supports steady satiety and recovery.",
    percent: 72,
    accent: "secondary",
  },
  {
    id: "carbs",
    label: "Carbohydrates",
    value: "— g",
    target: "Sample goal: 240 g",
    detail: "Balanced around whole grains and fruit.",
    percent: 58,
    accent: "warm",
  },
  {
    id: "fiber",
    label: "Dietary Fiber",
    value: "— g",
    target: "Reference: 30 g",
    detail: "Placeholder botanical fiber preview.",
    percent: 52,
    accent: "fiber",
  },
] as const;

export const NUTRITION_OVERVIEW_METRICS: readonly NutritionMetric[] = [
  {
    id: "avg-calories",
    label: "Sample Energy",
    value: "— kcal",
    target: "Illustrative range: 1,950–2,200",
    detail: "Not a personal health measurement",
    percent: 62,
    accent: "primary",
  },
  {
    id: "protein-ratio",
    label: "Protein Share",
    value: "—%",
    target: "Illustrative share: 20–30%",
    detail: "Placeholder layout metric",
    percent: 28,
    accent: "secondary",
  },
  {
    id: "fiber",
    label: "Dietary Fiber",
    value: "— g",
    target: "Reference: 30 g / day",
    detail: "Placeholder fiber estimate",
    percent: 56,
    accent: "fiber",
  },
  {
    id: "hydration",
    label: "Hydration",
    value: "— L",
    target: "Reference: 2.5 L / day",
    detail: "Placeholder hydration slot",
    percent: 44,
    accent: "warm",
  },
] as const;

export const PLACEHOLDER_MACROS: readonly MacroItem[] = [
  {
    id: "protein",
    label: "Protein",
    grams: "— g",
    targetGrams: "120 g sample target",
    sharePercent: 28,
    barClassName: "bg-macro-protein",
    dotClassName: "bg-macro-protein",
    note: "Legumes, wild salmon, pasture eggs, and cultured dairy.",
  },
  {
    id: "carbs",
    label: "Carbohydrates",
    grams: "— g",
    targetGrams: "240 g sample target",
    sharePercent: 46,
    barClassName: "bg-macro-carbs",
    dotClassName: "bg-macro-carbs",
    note: "Quinoa, rolled oats, root vegetables, and fresh berries.",
  },
  {
    id: "fat",
    label: "Healthy Fats",
    grams: "— g",
    targetGrams: "70 g sample target",
    sharePercent: 26,
    barClassName: "bg-macro-fat",
    dotClassName: "bg-macro-fat",
    note: "Extra-virgin olive oil, salmon, almonds, and ripe avocado.",
  },
] as const;

export const PLACEHOLDER_MICRONUTRIENTS: readonly MicronutrientItem[] = [
  {
    id: "vit-c",
    name: "Vitamin C",
    amount: "— mg",
    dailyValue: "Ref. 90 mg",
    percent: 0,
    sourceHint: "Citrus, berries, roasted peppers",
  },
  {
    id: "vit-d",
    name: "Vitamin D",
    amount: "— mcg",
    dailyValue: "Ref. 20 mcg",
    percent: 0,
    sourceHint: "Salmon, eggs, fortified staples",
  },
  {
    id: "iron",
    name: "Iron",
    amount: "— mg",
    dailyValue: "Ref. 18 mg",
    percent: 0,
    sourceHint: "Baby spinach, chickpeas, legumes",
  },
  {
    id: "calcium",
    name: "Calcium",
    amount: "— mg",
    dailyValue: "Ref. 1,000 mg",
    percent: 0,
    sourceHint: "Greek yogurt, feta, leafy greens",
  },
  {
    id: "potassium",
    name: "Potassium",
    amount: "— mg",
    dailyValue: "Ref. 3,400 mg",
    percent: 0,
    sourceHint: "Avocado, heirloom tomato, herbs",
  },
  {
    id: "magnesium",
    name: "Magnesium",
    amount: "— mg",
    dailyValue: "Ref. 400 mg",
    percent: 0,
    sourceHint: "Rolled oats, almonds, chia seeds",
  },
] as const;

export const INITIAL_INGREDIENT_ROWS: readonly IngredientRowDraft[] = [
  { id: "ing-1", name: "Quinoa, uncooked", quantity: "120", unit: "g" },
  { id: "ing-2", name: "Roasted chickpeas", quantity: "1", unit: "cup" },
  { id: "ing-3", name: "Extra-virgin olive oil", quantity: "1", unit: "tbsp" },
] as const;
