import { randomBytes } from "node:crypto";
import { or } from "@prisma/orm-postgres/orm-client";
import { getDb } from "@/lib/db";
import { mapRecipeRow } from "@/lib/db/mappers";
import { calculateRecipeNutrition } from "@/lib/nutrition/calculator";
import { mapIngredientRow } from "@/lib/db/mappers";
import type { CreateRecipeInput, UpdateRecipeInput } from "@/lib/validation/recipe";
import type { PublicUser, RecipeDTO } from "@/types/domain";

function buildSlug(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
  const suffix = randomBytes(3).toString("hex");
  return `${base || "recipe"}-${suffix}`;
}

const DEFAULT_IMAGES: Record<string, string> = {
  breakfast: "/images/recipe-berry-oats.jpg",
  lunch: "/images/recipe-quinoa-bowl.jpg",
  dinner: "/images/recipe-salmon-greens.jpg",
  snack: "/images/recipe-egg-wrap.jpg",
  dessert: "/images/recipe-berry-oats.jpg",
  beverage: "/images/nutrition-harvest.jpg",
};

export async function listRecipes(options: {
  viewer: PublicUser | null;
  category?: string;
  search?: string;
  mineOnly?: boolean;
}): Promise<RecipeDTO[]> {
  const db = getDb();
  if (!db) throw new Error("Database is not configured.");

  const { viewer, mineOnly } = options;
  const category = options.category?.trim().toLowerCase();
  const search = options.search?.trim();

  const rows = await db.orm.public.Recipe
    .with((q) => {
      if (mineOnly && viewer) {
        return q.where({ ownerId: viewer.id });
      }
      if (!viewer) {
        return q.where({ isPublic: true });
      }
      if (viewer.role === "ADMIN" || viewer.role === "COOK") {
        return q;
      }
      return q.where((r) => or(r.isPublic.eq(true), r.ownerId.eq(viewer.id)));
    })
    .with((q) =>
      category && category !== "all"
        ? q.where((r) => r.category.eq(category as "breakfast"))
        : q
    )
    .with((q) => (search ? q.where((r) => r.title.ilike(`%${search}%`)) : q))
    .include("owner", (u) => u.select("name"))
    .include("ingredients", (ri) =>
      ri.include("ingredient").orderBy((x) => x.displayOrder.asc())
    )
    .include("steps", (s) => s.orderBy((x) => x.stepNumber.asc()))
    .orderBy((r) => r.createdAt.desc())
    .all();

  return rows.map(mapRecipeRow);
}

export async function getRecipeById(
  id: string,
  viewer: PublicUser | null
): Promise<RecipeDTO | null> {
  const db = getDb();
  if (!db) throw new Error("Database is not configured.");

  const row = await db.orm.public.Recipe.where({ id })
    .include("owner", (u) => u.select("name"))
    .include("ingredients", (ri) =>
      ri.include("ingredient").orderBy((x) => x.displayOrder.asc())
    )
    .include("steps", (s) => s.orderBy((x) => x.stepNumber.asc()))
    .first();

  if (!row) return null;

  const canView =
    row.isPublic ||
    (viewer &&
      (row.ownerId === viewer.id ||
        viewer.role === "ADMIN" ||
        viewer.role === "COOK"));

  if (!canView) return null;
  return mapRecipeRow(row);
}

export async function createRecipe(
  input: CreateRecipeInput,
  owner: PublicUser
): Promise<
  { ok: true; recipe: RecipeDTO } | { ok: false; message: string; status: number }
> {
  const db = getDb();
  if (!db) return { ok: false, message: "Database is not configured.", status: 503 };

  const ingredientIds = Array.from(
    new Set(input.ingredients.map((i) => i.ingredientId))
  );
  const foundIngredients = await db.orm.public.Ingredient.where((ing) =>
    ing.id.in(ingredientIds)
  ).all();

  if (foundIngredients.length !== ingredientIds.length) {
    return {
      ok: false,
      message: "One or more selected ingredients were not found.",
      status: 400,
    };
  }

  const ingMap = new Map(foundIngredients.map((i) => [i.id, mapIngredientRow(i)]));
  const nutrition = calculateRecipeNutrition(
    input.ingredients.map((ri) => ({
      ingredient: ingMap.get(ri.ingredientId)!,
      quantity: Number(ri.quantity),
      unit: ri.unit,
    })),
    input.servings
  );

  const priceCents = Math.max(699, nutrition.estimatedPriceCents + 350);
  const slug = input.slug?.trim() || buildSlug(input.title);
  const imagePath =
    input.imagePath?.trim() || DEFAULT_IMAGES[input.category] || "/images/recipe-quinoa-bowl.jpg";

  const createdId = await db.transaction(async (tx) => {
    const recipe = await tx.orm.public.Recipe.create({
      title: input.title.trim(),
      slug,
      description: input.description?.trim() || null,
      servings: input.servings,
      prepMinutes: input.prepMinutes,
      cookMinutes: input.cookMinutes ?? null,
      difficulty: input.difficulty,
      category: input.category,
      imagePath,
      ownerId: owner.id,
      isPublic: owner.role === "ADMIN" ? (input.isPublic ?? true) : (input.isPublic ?? false),
      priceCents,
    });

    for (let idx = 0; idx < input.ingredients.length; idx++) {
      const item = input.ingredients[idx]!;
      await tx.orm.public.RecipeIngredient.create({
        recipeId: recipe.id,
        ingredientId: item.ingredientId,
        quantity: item.quantity,
        unit: item.unit,
        displayOrder: idx,
        preparationNote: item.preparationNote?.trim() || null,
      });
    }

    if (input.steps && input.steps.length > 0) {
      for (let idx = 0; idx < input.steps.length; idx++) {
        const step = input.steps[idx]!;
        await tx.orm.public.RecipeStep.create({
          recipeId: recipe.id,
          stepNumber: idx + 1,
          instructions: step.instructions.trim(),
          durationMinutes: step.durationMinutes ?? null,
        });
      }
    }

    return recipe.id;
  });

  const full = await getRecipeById(createdId, owner);
  if (!full) {
    return { ok: false, message: "Failed to reload created recipe.", status: 500 };
  }
  return { ok: true, recipe: full };
}

export async function updateRecipe(
  id: string,
  input: UpdateRecipeInput,
  actor: PublicUser
): Promise<
  { ok: true; recipe: RecipeDTO } | { ok: false; message: string; status: number }
> {
  const db = getDb();
  if (!db) return { ok: false, message: "Database is not configured.", status: 503 };

  const existing = await db.orm.public.Recipe.where({ id }).first();
  if (!existing) {
    return { ok: false, message: "Recipe not found.", status: 404 };
  }

  if (existing.ownerId !== actor.id && actor.role !== "ADMIN") {
    return { ok: false, message: "You do not own this recipe.", status: 403 };
  }

  let computedPriceCents = existing.priceCents;

  if (input.ingredients) {
    const ingredientIds = Array.from(
      new Set(input.ingredients.map((i) => i.ingredientId))
    );
    const foundIngredients = await db.orm.public.Ingredient.where((ing) =>
      ing.id.in(ingredientIds)
    ).all();

    if (foundIngredients.length !== ingredientIds.length) {
      return {
        ok: false,
        message: "One or more selected ingredients were not found.",
        status: 400,
      };
    }

    const ingMap = new Map(foundIngredients.map((i) => [i.id, mapIngredientRow(i)]));
    const nutrition = calculateRecipeNutrition(
      input.ingredients.map((ri) => ({
        ingredient: ingMap.get(ri.ingredientId)!,
        quantity: Number(ri.quantity),
        unit: ri.unit,
      })),
      input.servings ?? existing.servings
    );
    computedPriceCents = Math.max(699, nutrition.estimatedPriceCents + 350);
  }

  await db.transaction(async (tx) => {
    await tx.orm.public.Recipe.where({ id }).updateFirst({
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() || null }
        : {}),
      ...(input.servings !== undefined ? { servings: input.servings } : {}),
      ...(input.prepMinutes !== undefined ? { prepMinutes: input.prepMinutes } : {}),
      ...(input.cookMinutes !== undefined
        ? { cookMinutes: input.cookMinutes ?? null }
        : {}),
      ...(input.difficulty !== undefined ? { difficulty: input.difficulty } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}),
      ...(input.imagePath !== undefined
        ? { imagePath: input.imagePath?.trim() || null }
        : {}),
      priceCents: computedPriceCents,
    });

    if (input.ingredients) {
      await tx.orm.public.RecipeIngredient.where({ recipeId: id }).deleteAll();
      for (let idx = 0; idx < input.ingredients.length; idx++) {
        const item = input.ingredients[idx]!;
        await tx.orm.public.RecipeIngredient.create({
          recipeId: id,
          ingredientId: item.ingredientId,
          quantity: item.quantity,
          unit: item.unit,
          displayOrder: idx,
          preparationNote: item.preparationNote?.trim() || null,
        });
      }
    }

    if (input.steps) {
      await tx.orm.public.RecipeStep.where({ recipeId: id }).deleteAll();
      for (let idx = 0; idx < input.steps.length; idx++) {
        const step = input.steps[idx]!;
        await tx.orm.public.RecipeStep.create({
          recipeId: id,
          stepNumber: idx + 1,
          instructions: step.instructions.trim(),
          durationMinutes: step.durationMinutes ?? null,
        });
      }
    }
  });

  const updated = await getRecipeById(id, actor);
  if (!updated) {
    return { ok: false, message: "Failed to reload updated recipe.", status: 500 };
  }
  return { ok: true, recipe: updated };
}

export async function deleteRecipe(
  id: string,
  actor: PublicUser
): Promise<{ ok: true } | { ok: false; message: string; status: number }> {
  const db = getDb();
  if (!db) return { ok: false, message: "Database is not configured.", status: 503 };

  const existing = await db.orm.public.Recipe.where({ id }).first();
  if (!existing) {
    return { ok: false, message: "Recipe not found.", status: 404 };
  }

  if (existing.ownerId !== actor.id && actor.role !== "ADMIN") {
    return { ok: false, message: "You do not own this recipe.", status: 403 };
  }

  await db.orm.public.Recipe.where({ id }).deleteFirst();
  return { ok: true };
}
