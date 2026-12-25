# NutriCraft Backend & Database Architecture

This document describes the Milestone 0.9 backend and PostgreSQL foundation for NutriCraft. All frontend routes and design-system components from Milestones 0.7 and 0.8 remain preserved; live recipe persistence and frontend-to-API wiring will be implemented in subsequent milestones.

---

## 1. Overall Architecture

NutriCraft runs as a full-stack **Next.js 16 (App Router) + TypeScript** application with no separate Express server.

```text
nutricraft/
├── prisma.config.ts              # Prisma ORM 8 envelope config (dotenv + PostgreSQL target)
├── prisma/
│   ├── contract.prisma           # Single source of truth for the PostgreSQL schema (// use prisma-8)
│   ├── contract.json             # Auto-generated Contract IR (do not edit manually)
│   └── contract.d.ts             # Auto-generated TypeScript contract types (do not edit manually)
├── app/
│   └── api/
│       └── health/
│           └── route.ts          # GET /api/health Route Handler
├── lib/
│   ├── env.ts                    # Server-only validated environment access
│   ├── api-response.ts           # Standardized JSON response & safe error envelope helpers
│   ├── db/
│   │   ├── client.ts             # Lazy Prisma ORM 8 singleton + safe PostgreSQL health probe
│   │   └── index.ts              # Barrel export
│   └── validation/
│       ├── common.ts             # Shared Zod primitives (enums, slugs, decimals, normalization)
│       └── recipe.ts             # Future Recipe & Ingredient input validation schemas
├── repositories/
│   ├── recipe.repository.ts      # Typed Recipe data-access interface (no fake persistence)
│   └── ingredient.repository.ts  # Typed Ingredient data-access interface
├── services/
│   └── health.service.ts         # Business-layer health status aggregation
├── types/
│   └── api.ts                    # Shared API envelope and health payload types
└── .env.example                  # Safe placeholder environment template
```

Layer responsibilities:
- **Route Handlers (`app/api/**`)**: HTTP parsing, Zod input validation, calling services, returning `apiSuccess` / `apiError`.
- **Services (`services/**`)**: Business logic, orchestration, transactions, and future nutrition calculation rules.
- **Repositories (`repositories/**`)**: Encapsulated Prisma ORM 8 queries so route handlers and services stay decoupled from low-level query details.
- **Database (`lib/db/**`, `prisma/**`)**: Contract source, emitted artefacts, lazy singleton client, and connectivity checks.

---

## 2. Database Entities & Relationships

PostgreSQL is the sole target database, modeled via **Prisma ORM 8.0.1** (`prisma/contract.prisma`).

```mermaid
erDiagram
    Recipe ||--o{ RecipeIngredient : "has"
    Ingredient ||--o{ RecipeIngredient : "used in"
    Recipe ||--o{ RecipeStep : "contains"

    Recipe {
        uuid id PK
        varchar_140 title
        varchar_120 slug UK
        text description
        int servings
        int prep_minutes
        int cook_minutes
        text difficulty "CHECK enum"
        text category "CHECK enum"
        varchar_300 image_path
        timestamptz created_at
        timestamptz updated_at
    }

    Ingredient {
        uuid id PK
        varchar_120 name
        varchar_120 normalized_name UK
        text default_unit "CHECK enum"
        decimal_10_3 nutrition_reference_amount
        text nutrition_reference_unit "CHECK enum"
        decimal_10_2 calories
        decimal_10_3 protein_grams
        decimal_10_3 carbs_grams
        decimal_10_3 fat_grams
        decimal_10_3 fiber_grams
        decimal_10_3 sugar_grams
        decimal_10_2 sodium_milligrams
        varchar_120 nutrition_source
        varchar_160 nutrition_source_ref
        boolean nutrition_verified
        timestamptz nutrition_verified_at
        timestamptz created_at
        timestamptz updated_at
    }

    RecipeIngredient {
        uuid id PK
        uuid recipe_id FK "ON DELETE CASCADE"
        uuid ingredient_id FK "ON DELETE RESTRICT"
        decimal_10_3 quantity
        text unit "CHECK enum"
        int display_order
        varchar_200 preparation_note
    }

    RecipeStep {
        uuid id PK
        uuid recipe_id FK "ON DELETE CASCADE"
        int step_number
        text instructions
        int duration_minutes
    }
```

### Key Modeling Decisions
- **UUIDv7 primary keys**: `id Uuid @id @onCreate(uuid(7))` produces native PostgreSQL `uuid` keys generated client-side with time-ordered locality.
- **Enums with CHECK constraints**: `RecipeCategory`, `RecipeDifficulty`, and `MeasurementUnit` use `@@type("pg/text@1")`, which instructs Prisma ORM 8 to store readable text columns protected by planner-generated PostgreSQL `CHECK` constraints (easier and safer to evolve than native PG enum types).
- **Duplicate-ingredient prevention**: `Ingredient.normalizedName` is uniquely indexed (lowercase, trimmed, collapsed whitespace via `normalizeIngredientName`).
- **Repeatable ingredients per recipe**: `RecipeIngredient` uses `@@unique([recipeId, displayOrder])` instead of `[recipeId, ingredientId]`, allowing legitimate culinary cases where the same ingredient appears more than once (for example, olive oil for roasting and again for dressing).
- **Referential integrity**: Deleting a `Recipe` cascades to its `RecipeIngredient` and `RecipeStep` rows; deleting an `Ingredient` still referenced by a recipe is restricted (`onDelete: Restrict`).
- **Exact decimal precision**: Quantities and nutrient values use `Decimal(precision, scale, as: string)` to prevent binary floating-point drift.

---

## 3. Nutrition Data Rules, Virtual Kitchen Alignment & Future Calculations

### Supporting the Virtual Kitchen (Core Product)
NutriCraft's main product is the **Virtual Kitchen**, where users will interactively select ingredients, adjust quantities/units, prepare recipes step-by-step, and observe live nutritional feedback. The normalized database model prepares for this without storing premature 3D engine state:
- **`Ingredient`** serves as the canonical pantry catalog with duplicate-safe `normalizedName`, `defaultUnit`, reference nutrition profile, and verification metadata so Virtual Kitchen ingredients map cleanly to real nutrition records.
- **`RecipeIngredient`** models exact ordered ingredient placements (`displayOrder`, `quantity`, `unit`, `preparationNote`) and permits the same ingredient to appear multiple times in a single recipe (e.g., oil for roasting and dressing).
- **`RecipeStep`** stores ordered preparation actions (`stepNumber`, `instructions`, optional `durationMinutes`) that future Virtual Kitchen station flows and timers can synchronize with.
- **`Recipe`** keeps reusable dish metadata (`slug`, `servings`, `prepMinutes`, `cookMinutes`, `difficulty`, `category`, `imagePath`) independent from rendering assets.

### Unknown vs. Zero
- All nutrient columns on `Ingredient` are nullable.
- **`NULL` means unknown / unrecorded — never `0`.** Zero must only be stored when a source explicitly reports zero (for example, `0 g` fiber in olive oil).
- Provenance is tracked via `nutritionSource`, `nutritionSourceRef`, `nutritionVerified`, and `nutritionVerifiedAt`.

### Reference Quantities & Units
- Each ingredient's nutrient values are stored relative to `nutritionReferenceAmount` + `nutritionReferenceUnit` (typically `100 g` for solids or `100 ml` for liquids).
- Units are stored explicitly: `calories` (kcal), `proteinGrams` (g), `carbsGrams` (g), `fatGrams` (g), `fiberGrams` (g), `sugarGrams` (g), `sodiumMilligrams` (mg).

### Planned Recipe Nutrition Calculation (Future Milestone)
When the calculation engine is implemented in `services/`:
1. For each `RecipeIngredient`, convert `quantity` from `recipeIngredient.unit` into `ingredient.nutritionReferenceUnit`:
   - **Mass conversions**: `1 kg = 1000 g`, `1 oz ≈ 28.3495 g`.
   - **Volume conversions**: `1 l = 1000 ml`, `1 cup = 240 ml` (or metric `250 ml` standardized consistently), `1 tbsp = 15 ml`, `1 tsp = 5 ml`.
   - **Cross-dimension (`volume ↔ mass`) or `piece`**: Requires an explicit ingredient-specific density or piece-weight conversion table (to be added later). Do not guess densities silently.
2. Compute scale factor: `factor = convertedQuantity / nutritionReferenceAmount`.
3. Multiply each known nutrient by `factor` and accumulate across ingredients.
4. Track completeness: if any ingredient has `NULL` for a nutrient or lacks a valid unit conversion, flag the recipe total as **partial / incomplete** rather than pretending the sum is exact.
5. Divide totals by `recipe.servings` for per-serving estimates.

---

## 4. Environment Configuration & Security

1. Copy `.env.example` to `.env` (for Prisma CLI commands) or `.env.local` (for Next.js dev/runtime):
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/nutricraft?schema=public"
   ```
2. **Never commit `.env` or `.env.local`.** `.gitignore` ignores `.env*` while keeping `!.env.example` tracked.
3. **Server-only boundary**: `lib/env.ts` and `lib/db/*` must only be imported from Server Components, Route Handlers, Services, or Repositories — never from Client Components.
4. **Safe error responses**: `GET /api/health` and `apiError()` never expose connection strings, hostnames, stack traces, internal paths, or raw PostgreSQL driver errors.
5. **No secrets in config**: `prisma.config.ts` loads `DATABASE_URL` via `dotenv/config` and `process.env["DATABASE_URL"]`.

---

## 5. Prisma ORM 8 Setup & Migration Workflow

Prisma ORM 8 replaces legacy `schema.prisma` + `prisma generate` with a **data contract** (`prisma/contract.prisma`) and **emitted artefacts** (`prisma/contract.json` + `prisma/contract.d.ts`).

### Available Scripts
| Command | Purpose |
| --- | --- |
| `npm run db:emit` | Runs `prisma contract emit` to validate `prisma/contract.prisma` and regenerate `contract.json` and `contract.d.ts`. |
| `npm run db:verify` | Runs `prisma db verify` against `DATABASE_URL` to detect schema/signature drift (requires live PostgreSQL). |

### Connecting a Real PostgreSQL Database (Next Milestone)
Once you provision PostgreSQL (local Docker/native Postgres 15–18, Neon, Supabase, or Prisma Postgres):
1. Set `DATABASE_URL` in `nutricraft/.env` (and `.env.local` if preferred for Next.js).
2. Run `npx prisma db init` to apply the contract to an empty database and write its contract signature in `prisma.signatures`.
3. For subsequent schema edits:
   - Edit `prisma/contract.prisma`.
   - Run `npm run db:emit`.
   - Plan and apply migrations with `npx prisma migration plan` and `npx prisma db migrate`.
4. Test connectivity with `GET /api/health` (should report HTTP `200`, `status: "ok"`, `database.status: "connected"`).

---

## 6. API Foundation

### `GET /api/health`
Returns a standardized JSON envelope with `Cache-Control: no-store`:

- **When `DATABASE_URL` is connected** → HTTP `200`:
  ```json
  {
    "ok": true,
    "data": {
      "service": "nutricraft",
      "status": "ok",
      "environment": "development",
      "database": {
        "configured": true,
        "status": "connected",
        "message": "PostgreSQL connection verified."
      }
    },
    "timestamp": "..."
  }
  ```
- **When `DATABASE_URL` is unset or malformed** → HTTP `200` (`status: "degraded"`, `database.status: "unconfigured"`).
- **When `DATABASE_URL` is set but unreachable** → HTTP `503` (`status: "degraded"`, `database.status: "unavailable"`).

---

## 7. Running Locally

```bash
cd nutricraft
npm install
npm run db:emit       # Generates prisma/contract.json and prisma/contract.d.ts
npm run dev           # Starts Next.js on http://localhost:3000
```

Verify the health endpoint in another terminal or browser: `http://localhost:3000/api/health`.

---

## 8. Remaining Work (Future Milestones)
- Provision PostgreSQL instance and run `prisma db init` + initial persistence verification.
- Implement concrete Prisma ORM 8 repositories matching `RecipeRepository` and `IngredientRepository`.
- Add full Recipe & Ingredient CRUD Route Handlers (`/api/recipes`, `/api/recipes/[slug]`, `/api/ingredients`).
- Connect `/recipes`, `/recipes/create`, `/dashboard`, and `/nutrition` to real backend data.
- Add ingredient density/piece conversion tables and the nutrition calculation engine.
- Add authentication, user profiles, and ownership scoping when scheduled.
