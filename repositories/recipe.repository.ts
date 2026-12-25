import type { CreateRecipeInput } from "@/lib/validation/recipe";

/**
 * Repository contract for future PostgreSQL-backed Recipe data access.
 *
 * Intentionally contains NO fake/in-memory implementation in Milestone 0.9.
 * Concrete Prisma ORM 8 queries will be added once a live PostgreSQL database
 * is provisioned and the initial migration is applied.
 */

export interface RecipeSummaryRecord {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  servings: number;
  prepMinutes: number;
  cookMinutes: number | null;
  difficulty: string;
  category: string;
  imagePath: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecipeRepository {
  findMany(params?: {
    category?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<RecipeSummaryRecord[]>;
  findBySlug(slug: string): Promise<RecipeSummaryRecord | null>;
  create(input: CreateRecipeInput): Promise<RecipeSummaryRecord>;
}
