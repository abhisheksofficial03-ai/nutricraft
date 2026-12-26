import "dotenv/config";
import { hashPassword } from "../lib/auth/password";
import { getDb } from "../lib/db";
import { mapIngredientRow, mapRecipeRow } from "../lib/db/mappers";
import { SUPERMARKET_ITEMS } from "../lib/kitchen/supermarket-catalog";
import { normalizeIngredientName } from "../lib/validation/common";
import type { OrderRecipeSnapshot } from "../types/domain";

/**
 * Reproducible idempotent seed script for NutriCraft local development/demo.
 * Run with: `npm run db:seed`
 *
 * Local demo accounts (all share password from DEMO_SEED_PASSWORD or "NutriDemo!2026"):
 * - Customer:         maya@nutricraft.local
 * - Cook:             john@nutricraft.local
 * - Delivery Partner: sam@nutricraft.local
 * - Admin:            admin@nutricraft.local
 */

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || "NutriDemo!2026";

const SEED_INGREDIENTS = [
  {
    name: "Quinoa, Cooked",
    category: "grain",
    defaultUnit: "g" as const,
    iconKey: "grain",
    colorHex: "#d8c499",
    pricePerUnitCents: 95,
    gramsPerCup: "185",
    densityGPerMl: "0.78",
    calories: "120",
    proteinGrams: "4.4",
    carbsGrams: "21.3",
    fatGrams: "1.9",
    fiberGrams: "2.8",
    sugarGrams: "0.9",
    sodiumMilligrams: "7",
  },
  {
    name: "Brown Rice, Cooked",
    category: "grain",
    defaultUnit: "g" as const,
    iconKey: "grain",
    colorHex: "#c9a87c",
    pricePerUnitCents: 55,
    gramsPerCup: "195",
    densityGPerMl: "0.82",
    calories: "112",
    proteinGrams: "2.6",
    carbsGrams: "23.5",
    fatGrams: "0.9",
    fiberGrams: "1.8",
    sugarGrams: "0.4",
    sodiumMilligrams: "5",
  },
  {
    name: "Rolled Oats",
    category: "grain",
    defaultUnit: "g" as const,
    iconKey: "grain",
    colorHex: "#e3d1ae",
    pricePerUnitCents: 45,
    gramsPerCup: "90",
    densityGPerMl: "0.41",
    calories: "389",
    proteinGrams: "16.9",
    carbsGrams: "66.3",
    fatGrams: "6.9",
    fiberGrams: "10.6",
    sugarGrams: "0.9",
    sodiumMilligrams: "2",
  },
  {
    name: "Whole-Grain Tortilla",
    category: "grain",
    defaultUnit: "piece" as const,
    iconKey: "bread",
    colorHex: "#d1a970",
    pricePerUnitCents: 80,
    gramsPerPiece: "56",
    calories: "290",
    proteinGrams: "9.5",
    carbsGrams: "49.0",
    fatGrams: "6.8",
    fiberGrams: "6.5",
    sugarGrams: "2.0",
    sodiumMilligrams: "440",
  },
  {
    name: "Sourdough Bread",
    category: "grain",
    defaultUnit: "piece" as const,
    iconKey: "bread",
    colorHex: "#be8f52",
    pricePerUnitCents: 65,
    gramsPerPiece: "50",
    calories: "272",
    proteinGrams: "9.0",
    carbsGrams: "52.0",
    fatGrams: "2.4",
    fiberGrams: "3.2",
    sugarGrams: "1.5",
    sodiumMilligrams: "510",
  },
  {
    name: "Chicken Breast, Grilled",
    category: "protein",
    defaultUnit: "g" as const,
    iconKey: "protein",
    colorHex: "#e6b89c",
    pricePerUnitCents: 185,
    gramsPerCup: "140",
    calories: "165",
    proteinGrams: "31.0",
    carbsGrams: "0.0",
    fatGrams: "3.6",
    fiberGrams: "0.0",
    sugarGrams: "0.0",
    sodiumMilligrams: "74",
  },
  {
    name: "Salmon Fillet",
    category: "protein",
    defaultUnit: "g" as const,
    iconKey: "fish",
    colorHex: "#eb896e",
    pricePerUnitCents: 310,
    gramsPerPiece: "150",
    calories: "208",
    proteinGrams: "20.4",
    carbsGrams: "0.0",
    fatGrams: "13.4",
    fiberGrams: "0.0",
    sugarGrams: "0.0",
    sodiumMilligrams: "59",
  },
  {
    name: "Pasture Egg",
    category: "protein",
    defaultUnit: "piece" as const,
    iconKey: "egg",
    colorHex: "#f4d378",
    pricePerUnitCents: 85,
    gramsPerPiece: "50",
    calories: "143",
    proteinGrams: "12.6",
    carbsGrams: "0.7",
    fatGrams: "9.5",
    fiberGrams: "0.0",
    sugarGrams: "0.4",
    sodiumMilligrams: "142",
  },
  {
    name: "Roasted Chickpeas",
    category: "protein",
    defaultUnit: "g" as const,
    iconKey: "legume",
    colorHex: "#d39c4c",
    pricePerUnitCents: 75,
    gramsPerCup: "164",
    calories: "164",
    proteinGrams: "8.9",
    carbsGrams: "27.4",
    fatGrams: "2.6",
    fiberGrams: "7.6",
    sugarGrams: "4.8",
    sodiumMilligrams: "190",
  },
  {
    name: "Greek Yogurt",
    category: "dairy",
    defaultUnit: "g" as const,
    iconKey: "bowl",
    colorHex: "#f7f3eb",
    pricePerUnitCents: 90,
    gramsPerCup: "245",
    densityGPerMl: "1.03",
    calories: "97",
    proteinGrams: "9.0",
    carbsGrams: "3.9",
    fatGrams: "5.0",
    fiberGrams: "0.0",
    sugarGrams: "3.6",
    sodiumMilligrams: "36",
  },
  {
    name: "Whole Milk",
    category: "dairy",
    defaultUnit: "ml" as const,
    iconKey: "liquid",
    colorHex: "#f5f1e6",
    pricePerUnitCents: 35,
    densityGPerMl: "1.03",
    calories: "61",
    proteinGrams: "3.2",
    carbsGrams: "4.8",
    fatGrams: "3.3",
    fiberGrams: "0.0",
    sugarGrams: "5.1",
    sodiumMilligrams: "43",
  },
  {
    name: "Feta Cheese",
    category: "dairy",
    defaultUnit: "g" as const,
    iconKey: "cube",
    colorHex: "#f2ece1",
    pricePerUnitCents: 165,
    gramsPerCup: "150",
    calories: "264",
    proteinGrams: "14.2",
    carbsGrams: "4.1",
    fatGrams: "21.3",
    fiberGrams: "0.0",
    sugarGrams: "4.1",
    sodiumMilligrams: "917",
  },
  {
    name: "Baby Spinach",
    category: "produce",
    defaultUnit: "g" as const,
    iconKey: "leaf",
    colorHex: "#3a7d44",
    pricePerUnitCents: 110,
    gramsPerCup: "30",
    calories: "23",
    proteinGrams: "2.9",
    carbsGrams: "3.6",
    fatGrams: "0.4",
    fiberGrams: "2.2",
    sugarGrams: "0.4",
    sodiumMilligrams: "79",
  },
  {
    name: "Cherry Tomatoes",
    category: "produce",
    defaultUnit: "g" as const,
    iconKey: "round",
    colorHex: "#c84b31",
    pricePerUnitCents: 95,
    gramsPerCup: "149",
    gramsPerPiece: "17",
    calories: "18",
    proteinGrams: "0.9",
    carbsGrams: "3.9",
    fatGrams: "0.2",
    fiberGrams: "1.2",
    sugarGrams: "2.6",
    sodiumMilligrams: "5",
  },
  {
    name: "Red Onion",
    category: "produce",
    defaultUnit: "g" as const,
    iconKey: "round",
    colorHex: "#8f4f6b",
    pricePerUnitCents: 40,
    gramsPerCup: "160",
    gramsPerPiece: "110",
    calories: "40",
    proteinGrams: "1.1",
    carbsGrams: "9.3",
    fatGrams: "0.1",
    fiberGrams: "1.7",
    sugarGrams: "4.2",
    sodiumMilligrams: "4",
  },
  {
    name: "Sweet Potato",
    category: "produce",
    defaultUnit: "g" as const,
    iconKey: "cube",
    colorHex: "#d97a3a",
    pricePerUnitCents: 55,
    gramsPerCup: "133",
    gramsPerPiece: "130",
    calories: "86",
    proteinGrams: "1.6",
    carbsGrams: "20.1",
    fatGrams: "0.1",
    fiberGrams: "3.0",
    sugarGrams: "4.2",
    sodiumMilligrams: "55",
  },
  {
    name: "Tenderstem Broccoli",
    category: "produce",
    defaultUnit: "g" as const,
    iconKey: "leaf",
    colorHex: "#2e6b3e",
    pricePerUnitCents: 135,
    gramsPerCup: "91",
    calories: "34",
    proteinGrams: "2.8",
    carbsGrams: "6.6",
    fatGrams: "0.4",
    fiberGrams: "2.6",
    sugarGrams: "1.7",
    sodiumMilligrams: "33",
  },
  {
    name: "Cucumber",
    category: "produce",
    defaultUnit: "g" as const,
    iconKey: "round",
    colorHex: "#6ba368",
    pricePerUnitCents: 45,
    gramsPerCup: "104",
    gramsPerPiece: "200",
    calories: "15",
    proteinGrams: "0.7",
    carbsGrams: "3.6",
    fatGrams: "0.1",
    fiberGrams: "0.5",
    sugarGrams: "1.7",
    sodiumMilligrams: "2",
  },
  {
    name: "Mixed Berries",
    category: "fruit",
    defaultUnit: "g" as const,
    iconKey: "berry",
    colorHex: "#6a395b",
    pricePerUnitCents: 175,
    gramsPerCup: "145",
    calories: "57",
    proteinGrams: "0.7",
    carbsGrams: "14.5",
    fatGrams: "0.3",
    fiberGrams: "2.4",
    sugarGrams: "9.9",
    sodiumMilligrams: "1",
  },
  {
    name: "Banana",
    category: "fruit",
    defaultUnit: "piece" as const,
    iconKey: "round",
    colorHex: "#e8c84b",
    pricePerUnitCents: 40,
    gramsPerPiece: "118",
    calories: "89",
    proteinGrams: "1.1",
    carbsGrams: "22.8",
    fatGrams: "0.3",
    fiberGrams: "2.6",
    sugarGrams: "12.2",
    sodiumMilligrams: "1",
  },
  {
    name: "Ripe Avocado",
    category: "fat",
    defaultUnit: "g" as const,
    iconKey: "round",
    colorHex: "#6e8b3d",
    pricePerUnitCents: 165,
    gramsPerPiece: "150",
    gramsPerCup: "150",
    calories: "160",
    proteinGrams: "2.0",
    carbsGrams: "8.5",
    fatGrams: "14.7",
    fiberGrams: "6.7",
    sugarGrams: "0.7",
    sodiumMilligrams: "7",
  },
  {
    name: "Extra-Virgin Olive Oil",
    category: "fat",
    defaultUnit: "tbsp" as const,
    iconKey: "oil",
    colorHex: "#c9a82e",
    pricePerUnitCents: 120,
    densityGPerMl: "0.91",
    calories: "884",
    proteinGrams: "0.0",
    carbsGrams: "0.0",
    fatGrams: "100.0",
    fiberGrams: "0.0",
    sugarGrams: "0.0",
    sodiumMilligrams: "2",
  },
  {
    name: "Herb Spice Blend",
    category: "spice",
    defaultUnit: "tsp" as const,
    iconKey: "spice",
    colorHex: "#8f6f3e",
    pricePerUnitCents: 35,
    densityGPerMl: "0.52",
    calories: "260",
    proteinGrams: "9.0",
    carbsGrams: "52.0",
    fatGrams: "4.5",
    fiberGrams: "18.0",
    sugarGrams: "2.0",
    sodiumMilligrams: "85",
  },
];

async function runSeed() {
  const db = getDb();
  if (!db) {
    throw new Error("DATABASE_URL is not configured in environment.");
  }

  console.log("Seeding NutriCraft PostgreSQL database...");

  // 1. Seed Demo Users (idempotent by email)
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const demoUsers = [
    {
      name: "Maya Patel",
      email: "maya@nutricraft.local",
      role: "CUSTOMER" as const,
      phone: "+1-555-0142",
      address: "742 Evergreen Terrace, Apt 4B",
    },
    {
      name: "Chef John Morales",
      email: "john@nutricraft.local",
      role: "COOK" as const,
      phone: "+1-555-0190",
      address: "NutriCraft Studio Kitchen",
    },
    {
      name: "Sam Rivera",
      email: "sam@nutricraft.local",
      role: "DELIVERY_PARTNER" as const,
      phone: "+1-555-0165",
      address: "Central Dispatch Hub",
    },
    {
      name: "Ava Chen (Admin)",
      email: "admin@nutricraft.local",
      role: "ADMIN" as const,
      phone: "+1-555-0101",
      address: "NutriCraft Operations HQ",
    },
  ];

  const userByEmail = new Map<string, { id: string; name: string; email: string; role: string }>();

  for (const u of demoUsers) {
    let existing = await db.orm.public.User.where({ email: u.email }).first();
    if (!existing) {
      existing = await db.orm.public.User.create({
        name: u.name,
        email: u.email,
        passwordHash,
        role: u.role,
        active: true,
        phone: u.phone,
        address: u.address,
      });
    }
    userByEmail.set(u.email, existing);
  }

  const customer = userByEmail.get("maya@nutricraft.local")!;
  const cook = userByEmail.get("john@nutricraft.local")!;
  const driver = userByEmail.get("sam@nutricraft.local")!;
  const admin = userByEmail.get("admin@nutricraft.local")!;

  // 2. Seed Ingredients (idempotent by normalizedName)
  const ingredientByNorm = new Map<string, ReturnType<typeof mapIngredientRow>>();
  for (const ing of SEED_INGREDIENTS) {
    const normalizedName = normalizeIngredientName(ing.name);
    let existing = await db.orm.public.Ingredient.where({ normalizedName }).first();
    if (!existing) {
      existing = await db.orm.public.Ingredient.create({
        name: ing.name,
        normalizedName,
        category: ing.category,
        defaultUnit: ing.defaultUnit,
        active: true,
        iconKey: ing.iconKey,
        colorHex: ing.colorHex,
        pricePerUnitCents: ing.pricePerUnitCents,
        isDemoData: true,
        gramsPerPiece: "gramsPerPiece" in ing ? (ing.gramsPerPiece ?? null) : null,
        gramsPerCup: "gramsPerCup" in ing ? (ing.gramsPerCup ?? null) : null,
        densityGPerMl: "densityGPerMl" in ing ? (ing.densityGPerMl ?? null) : null,
        nutritionReferenceAmount: "100",
        nutritionReferenceUnit: "g",
        calories: ing.calories,
        proteinGrams: ing.proteinGrams,
        carbsGrams: ing.carbsGrams,
        fatGrams: ing.fatGrams,
        fiberGrams: ing.fiberGrams,
        sugarGrams: ing.sugarGrams,
        sodiumMilligrams: ing.sodiumMilligrams,
        nutritionSource: "USDA-inspired demo reference (prototype)",
        nutritionSourceRef: "DEMO-REF-V1",
        nutritionVerified: false,
      });
    }
    ingredientByNorm.set(normalizedName, mapIngredientRow(existing));
  }

  // 2b. Ensure all Virtual Supermarket ingredients exist in PostgreSQL (idempotent)
  for (const sm of SUPERMARKET_ITEMS) {
    const normalizedName = normalizeIngredientName(sm.name);
    if (ingredientByNorm.has(normalizedName)) continue;
    let existing = await db.orm.public.Ingredient.where({ normalizedName }).first();
    if (!existing) {
      existing = await db.orm.public.Ingredient.create({
        name: sm.name,
        normalizedName,
        category: sm.dbCategory,
        defaultUnit: sm.defaultUnit,
        active: true,
        iconKey: sm.iconKey,
        colorHex: sm.colorHex,
        pricePerUnitCents: sm.pricePerUnitCents,
        isDemoData: true,
        gramsPerPiece: sm.gramsPerPiece != null ? String(sm.gramsPerPiece) : null,
        gramsPerCup: sm.gramsPerCup != null ? String(sm.gramsPerCup) : null,
        densityGPerMl: sm.densityGPerMl != null ? String(sm.densityGPerMl) : null,
        nutritionReferenceAmount: "100",
        nutritionReferenceUnit: "g",
        calories: sm.calories != null ? String(sm.calories) : null,
        proteinGrams: sm.proteinGrams != null ? String(sm.proteinGrams) : null,
        carbsGrams: sm.carbsGrams != null ? String(sm.carbsGrams) : null,
        fatGrams: sm.fatGrams != null ? String(sm.fatGrams) : null,
        fiberGrams: sm.fiberGrams != null ? String(sm.fiberGrams) : null,
        sugarGrams: sm.sugarGrams != null ? String(sm.sugarGrams) : null,
        sodiumMilligrams: sm.sodiumMilligrams != null ? String(sm.sodiumMilligrams) : null,
        nutritionSource: "NutriCraft Virtual Supermarket reference (prototype)",
        nutritionSourceRef: `SM-${sm.id.toUpperCase()}`,
        nutritionVerified: false,
      });
    }
    ingredientByNorm.set(normalizedName, mapIngredientRow(existing));
  }

  const findIng = (name: string) => {
    const found = ingredientByNorm.get(normalizeIngredientName(name));
    if (!found) throw new Error(`Missing seeded ingredient: ${name}`);
    return found;
  };

  // 3. Seed Curated Public Recipes
  const seedRecipes = [
    {
      slug: "lemon-herb-quinoa-bowl",
      title: "Lemon Herb Quinoa Bowl",
      description:
        "Warm fluffy quinoa layered with crispy roasted chickpeas, cucumber ribbons, halved cherry tomatoes, baby spinach, and olive oil herb dressing.",
      servings: 2,
      prepMinutes: 15,
      cookMinutes: 10,
      difficulty: "easy" as const,
      category: "lunch" as const,
      imagePath: "/images/recipe-quinoa-bowl.jpg",
      priceCents: 1399,
      ownerId: admin.id,
      ingredients: [
        { name: "Quinoa, Cooked", quantity: "240", unit: "g" as const, note: "Warm and fluffed" },
        { name: "Roasted Chickpeas", quantity: "160", unit: "g" as const, note: "Crisped until golden" },
        { name: "Cherry Tomatoes", quantity: "120", unit: "g" as const, note: "Halved" },
        { name: "Cucumber", quantity: "100", unit: "g" as const, note: "Ribbon sliced" },
        { name: "Baby Spinach", quantity: "60", unit: "g" as const, note: "Rinsed" },
        { name: "Extra-Virgin Olive Oil", quantity: "1.5", unit: "tbsp" as const, note: "Drizzled over warm bowl" },
      ],
      steps: [
        { instructions: "Warm the cooked quinoa with a drizzle of olive oil and herb blend.", duration: 3 },
        { instructions: "Fold in roasted chickpeas, halved cherry tomatoes, and fresh spinach.", duration: 5 },
        { instructions: "Top with cucumber ribbons and serve immediately.", duration: 2 },
      ],
    },
    {
      slug: "greek-yogurt-berry-oats",
      title: "Greek Yogurt Berry Oats",
      description:
        "Creamy rolled oats swirled with thick Greek yogurt, glistening mixed berries, sliced banana, and a splash of milk.",
      servings: 1,
      prepMinutes: 10,
      cookMinutes: 0,
      difficulty: "easy" as const,
      category: "breakfast" as const,
      imagePath: "/images/recipe-berry-oats.jpg",
      priceCents: 949,
      ownerId: admin.id,
      ingredients: [
        { name: "Rolled Oats", quantity: "60", unit: "g" as const, note: "Soaked or lightly toasted" },
        { name: "Greek Yogurt", quantity: "150", unit: "g" as const, note: "Chilled and swirled" },
        { name: "Mixed Berries", quantity: "90", unit: "g" as const, note: "Fresh or thawed" },
        { name: "Whole Milk", quantity: "60", unit: "ml" as const, note: "For softening oats" },
        { name: "Banana", quantity: "0.5", unit: "piece" as const, note: "Sliced" },
      ],
      steps: [
        { instructions: "Combine rolled oats and milk in a chilled ceramic bowl.", duration: 2 },
        { instructions: "Swirl Greek yogurt gently across the oats.", duration: 2 },
        { instructions: "Finish with mixed berries and sliced banana.", duration: 2 },
      ],
    },
    {
      slug: "seared-salmon-charred-greens",
      title: "Seared Salmon & Charred Greens",
      description:
        "Crispy-skin pan-seared salmon fillet paired with charred tenderstem broccoli, glossy baby spinach, and golden olive oil.",
      servings: 2,
      prepMinutes: 10,
      cookMinutes: 20,
      difficulty: "moderate" as const,
      category: "dinner" as const,
      imagePath: "/images/recipe-salmon-greens.jpg",
      priceCents: 1899,
      ownerId: admin.id,
      ingredients: [
        { name: "Salmon Fillet", quantity: "300", unit: "g" as const, note: "Skin-on, patted dry" },
        { name: "Tenderstem Broccoli", quantity: "180", unit: "g" as const, note: "Trimmed" },
        { name: "Baby Spinach", quantity: "80", unit: "g" as const, note: "Wilted gently" },
        { name: "Extra-Virgin Olive Oil", quantity: "1", unit: "tbsp" as const, note: "For searing" },
        { name: "Herb Spice Blend", quantity: "1", unit: "tsp" as const, note: "Rubbed on fillet" },
      ],
      steps: [
        { instructions: "Season salmon fillets with herb spice blend and let rest 5 minutes.", duration: 5 },
        { instructions: "Sear salmon skin-side down in olive oil until crisp and golden.", duration: 8 },
        { instructions: "Char tenderstem broccoli in the pan and wilt baby spinach alongside.", duration: 7 },
      ],
    },
    {
      slug: "spinach-feta-egg-wrap",
      title: "Spinach & Feta Egg Wrap",
      description:
        "Toasted golden whole-grain wrap filled with fluffy scrambled eggs, wilted baby spinach, cherry tomatoes, and crumbled feta.",
      servings: 1,
      prepMinutes: 5,
      cookMinutes: 7,
      difficulty: "easy" as const,
      category: "breakfast" as const,
      imagePath: "/images/recipe-egg-wrap.jpg",
      priceCents: 1099,
      ownerId: customer.id,
      ingredients: [
        { name: "Whole-Grain Tortilla", quantity: "1", unit: "piece" as const, note: "Warmed" },
        { name: "Pasture Egg", quantity: "2", unit: "piece" as const, note: "Soft scrambled" },
        { name: "Baby Spinach", quantity: "45", unit: "g" as const, note: "Wilted with eggs" },
        { name: "Feta Cheese", quantity: "30", unit: "g" as const, note: "Crumbled" },
        { name: "Cherry Tomatoes", quantity: "40", unit: "g" as const, note: "Quartered" },
      ],
      steps: [
        { instructions: "Scramble eggs gently with spinach until just set.", duration: 4 },
        { instructions: "Fill tortilla with eggs, cherry tomatoes, and crumbled feta.", duration: 1 },
        { instructions: "Fold and toast seam-side down until golden.", duration: 2 },
      ],
    },
  ];

  const recipeIdsBySlug = new Map<string, string>();
  for (const r of seedRecipes) {
    let existing = await db.orm.public.Recipe.where({ slug: r.slug }).first();
    if (!existing) {
      existing = await db.orm.public.Recipe.create({
        title: r.title,
        slug: r.slug,
        description: r.description,
        servings: r.servings,
        prepMinutes: r.prepMinutes,
        cookMinutes: r.cookMinutes,
        difficulty: r.difficulty,
        category: r.category,
        imagePath: r.imagePath,
        ownerId: r.ownerId,
        isPublic: true,
        priceCents: r.priceCents,
      });

      for (let i = 0; i < r.ingredients.length; i++) {
        const item = r.ingredients[i]!;
        const ing = findIng(item.name);
        await db.orm.public.RecipeIngredient.create({
          recipeId: existing.id,
          ingredientId: ing.id,
          quantity: item.quantity,
          unit: item.unit,
          displayOrder: i,
          preparationNote: item.note,
        });
      }

      for (let i = 0; i < r.steps.length; i++) {
        const step = r.steps[i]!;
        await db.orm.public.RecipeStep.create({
          recipeId: existing.id,
          stepNumber: i + 1,
          instructions: step.instructions,
          durationMinutes: step.duration,
        });
      }
    }
    recipeIdsBySlug.set(r.slug, existing.id);
  }

  // 4. Seed Sample Orders across realistic lifecycle stages
  const buildSnapshot = async (slug: string): Promise<OrderRecipeSnapshot> => {
    const id = recipeIdsBySlug.get(slug)!;
    const row = await db.orm.public.Recipe.where({ id })
      .include("ingredients", (ri) =>
        ri.include("ingredient").orderBy((x) => x.displayOrder.asc())
      )
      .include("steps", (s) => s.orderBy((x) => x.stepNumber.asc()))
      .first();
    const mapped = mapRecipeRow(row!);
    return {
      recipeId: mapped.id,
      title: mapped.title,
      category: mapped.category,
      difficulty: mapped.difficulty,
      servings: mapped.servings,
      imagePath: mapped.imagePath,
      ingredients: mapped.ingredients.map((ri) => ({
        ingredientId: ri.ingredientId,
        name: ri.ingredientName,
        quantity: ri.quantity,
        unit: ri.unit,
        preparationNote: ri.preparationNote,
      })),
      steps: mapped.steps.map((s) => ({
        stepNumber: s.stepNumber,
        instructions: s.instructions,
        durationMinutes: s.durationMinutes,
      })),
      nutritionPerServing: mapped.nutrition.perServing,
      nutritionTotal: mapped.nutrition.total,
      capturedAt: new Date().toISOString(),
    };
  };

  const sampleOrders = [
    {
      orderNumber: "NC-SEED-1001",
      slug: "lemon-herb-quinoa-bowl",
      status: "PLACED" as const,
      paymentMethod: "ONLINE_PAYMENT" as const,
      paymentStatus: "PAID" as const,
      cookId: null as string | null,
      deliveryPartnerId: null as string | null,
      deliveryStatus: "UNASSIGNED" as const,
      events: [
        { status: "PLACED" as const, actor: customer, note: "Order placed online (simulated payment paid)." },
      ],
    },
    {
      orderNumber: "NC-SEED-1002",
      slug: "seared-salmon-charred-greens",
      status: "COOKING" as const,
      paymentMethod: "ONLINE_PAYMENT" as const,
      paymentStatus: "PAID" as const,
      cookId: cook.id,
      deliveryPartnerId: null as string | null,
      deliveryStatus: "UNASSIGNED" as const,
      events: [
        { status: "PLACED" as const, actor: customer, note: "Order placed." },
        { status: "ACCEPTED" as const, actor: cook, note: "Accepted into evening dinner queue." },
        { status: "COOKING" as const, actor: cook, note: "Searing salmon and prepping greens." },
      ],
    },
    {
      orderNumber: "NC-SEED-1003",
      slug: "spinach-feta-egg-wrap",
      status: "READY_FOR_PICKUP" as const,
      paymentMethod: "CASH_ON_DELIVERY" as const,
      paymentStatus: "PENDING" as const,
      cookId: cook.id,
      deliveryPartnerId: null as string | null,
      deliveryStatus: "UNASSIGNED" as const,
      events: [
        { status: "PLACED" as const, actor: customer, note: "Cash on Delivery selected." },
        { status: "ACCEPTED" as const, actor: cook, note: "Accepted by kitchen." },
        { status: "COOKING" as const, actor: cook, note: "Cooking started." },
        { status: "COOKING_COMPLETED" as const, actor: cook, note: "Wrapped and toasted golden." },
        { status: "READY_FOR_PICKUP" as const, actor: cook, note: "Packed at dispatch counter." },
      ],
    },
    {
      orderNumber: "NC-SEED-1004",
      slug: "greek-yogurt-berry-oats",
      status: "DELIVERED" as const,
      paymentMethod: "ONLINE_PAYMENT" as const,
      paymentStatus: "PAID" as const,
      cookId: cook.id,
      deliveryPartnerId: driver.id,
      deliveryStatus: "DELIVERED" as const,
      events: [
        { status: "PLACED" as const, actor: customer, note: "Morning breakfast order." },
        { status: "ACCEPTED" as const, actor: cook, note: "Accepted by kitchen." },
        { status: "COOKING" as const, actor: cook, note: "Assembling oats and fresh berries." },
        { status: "COOKING_COMPLETED" as const, actor: cook, note: "Ready." },
        { status: "READY_FOR_PICKUP" as const, actor: cook, note: "Chilled and sealed." },
        { status: "ASSIGNED_TO_DELIVERY" as const, actor: driver, note: "Accepted delivery route." },
        { status: "PICKED_UP" as const, actor: driver, note: "Picked up from kitchen." },
        { status: "OUT_FOR_DELIVERY" as const, actor: driver, note: "En route to Evergreen Terrace." },
        { status: "DELIVERED" as const, actor: driver, note: "Handed to customer." },
      ],
    },
  ];

  for (const ord of sampleOrders) {
    const existing = await db.orm.public.Order.where({
      orderNumber: ord.orderNumber,
    }).first();
    if (existing) continue;

    const snapshot = await buildSnapshot(ord.slug);
    const subtotalCents = 1299;
    const deliveryFeeCents = 299;
    const totalCents = subtotalCents + deliveryFeeCents;

    const created = await db.orm.public.Order.create({
      orderNumber: ord.orderNumber,
      customerId: customer.id,
      recipeId: recipeIdsBySlug.get(ord.slug)!,
      cookId: ord.cookId,
      deliveryPartnerId: ord.deliveryPartnerId,
      status: ord.status,
      servings: snapshot.servings,
      subtotalCents,
      deliveryFeeCents,
      totalCents,
      deliveryAddress: "742 Evergreen Terrace, Apt 4B",
      customerNotes: "Demo seeded order for NutriCraft MVP walkthrough.",
      recipeSnapshotJson: JSON.parse(JSON.stringify(snapshot)),
    });

    await db.orm.public.Payment.create({
      orderId: created.id,
      method: ord.paymentMethod,
      status: ord.paymentStatus,
      amountCents: totalCents,
      currency: "USD",
      referenceCode: `SEED-${ord.orderNumber}`,
      isSimulated: true,
      paidAt: ord.paymentStatus === "PAID" ? new Date() : null,
    });

    await db.orm.public.DeliveryAssignment.create({
      orderId: created.id,
      deliveryPartnerId: ord.deliveryPartnerId,
      status: ord.deliveryStatus,
      pickupNote: "NutriCraft Studio Kitchen — Dispatch Counter",
      dropoffAddress: "742 Evergreen Terrace, Apt 4B",
      assignedAt: ord.deliveryPartnerId ? new Date() : null,
      deliveredAt: ord.status === "DELIVERED" ? new Date() : null,
    });

    for (const ev of ord.events) {
      await db.orm.public.OrderEvent.create({
        orderId: created.id,
        status: ev.status,
        actorId: ev.actor.id,
        actorName: ev.actor.name,
        actorRole: ev.actor.role as "CUSTOMER" | "COOK" | "DELIVERY_PARTNER" | "ADMIN",
        note: ev.note,
      });
    }
  }

  console.log("Seed complete:");
  console.log(`- Users: ${demoUsers.length}`);
  console.log(`- Ingredients: ${ingredientByNorm.size}`);
  console.log(`- Recipes: ${seedRecipes.length}`);
  console.log(`- Orders: ${sampleOrders.length}`);
  await db.close();
}

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
