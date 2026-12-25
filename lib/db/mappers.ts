import type {
  DeliveryStatus,
  IngredientDTO,
  MeasurementUnit,
  OrderDTO,
  OrderEventDTO,
  OrderRecipeSnapshot,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  RecipeCategory,
  RecipeDTO,
  RecipeDifficulty,
  RecipeIngredientDTO,
  RecipeStepDTO,
  UserRole,
} from "@/types/domain";
import { calculateRecipeNutrition } from "@/lib/nutrition/calculator";

function toNum(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) ? n : null;
}

export function mapIngredientRow(row: {
  id: string;
  name: string;
  normalizedName: string;
  category: string;
  defaultUnit: string;
  active: boolean;
  iconKey: string | null;
  colorHex: string;
  pricePerUnitCents: number;
  isDemoData: boolean;
  gramsPerPiece: string | null;
  gramsPerCup: string | null;
  densityGPerMl: string | null;
  nutritionReferenceAmount: string | null;
  nutritionReferenceUnit: string | null;
  calories: string | null;
  proteinGrams: string | null;
  carbsGrams: string | null;
  fatGrams: string | null;
  fiberGrams: string | null;
  sugarGrams: string | null;
  sodiumMilligrams: string | null;
  nutritionSource: string | null;
  nutritionSourceRef: string | null;
  nutritionVerified: boolean;
}): IngredientDTO {
  return {
    id: row.id,
    name: row.name,
    normalizedName: row.normalizedName,
    category: row.category,
    defaultUnit: row.defaultUnit as MeasurementUnit,
    active: row.active,
    iconKey: row.iconKey,
    colorHex: row.colorHex,
    pricePerUnitCents: row.pricePerUnitCents,
    isDemoData: row.isDemoData,
    gramsPerPiece: toNum(row.gramsPerPiece),
    gramsPerCup: toNum(row.gramsPerCup),
    densityGPerMl: toNum(row.densityGPerMl),
    nutritionReferenceAmount: toNum(row.nutritionReferenceAmount),
    nutritionReferenceUnit: (row.nutritionReferenceUnit as MeasurementUnit) ?? null,
    calories: toNum(row.calories),
    proteinGrams: toNum(row.proteinGrams),
    carbsGrams: toNum(row.carbsGrams),
    fatGrams: toNum(row.fatGrams),
    fiberGrams: toNum(row.fiberGrams),
    sugarGrams: toNum(row.sugarGrams),
    sodiumMilligrams: toNum(row.sodiumMilligrams),
    nutritionSource: row.nutritionSource,
    nutritionSourceRef: row.nutritionSourceRef,
    nutritionVerified: row.nutritionVerified,
  };
}

export function mapRecipeRow(row: {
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
  ownerId: string | null;
  owner?: { name: string } | null;
  isPublic: boolean;
  priceCents: number;
  createdAt: Date;
  updatedAt: Date;
  ingredients?: Array<{
    id: string;
    ingredientId: string;
    quantity: string;
    unit: string;
    displayOrder: number;
    preparationNote: string | null;
    ingredient: Parameters<typeof mapIngredientRow>[0];
  }>;
  steps?: Array<{
    id: string;
    stepNumber: number;
    instructions: string;
    durationMinutes: number | null;
  }>;
}): RecipeDTO {
  const mappedIngredients: RecipeIngredientDTO[] = (row.ingredients ?? [])
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((ri) => {
      const ing = mapIngredientRow(ri.ingredient);
      return {
        id: ri.id,
        ingredientId: ri.ingredientId,
        ingredientName: ing.name,
        ingredientCategory: ing.category,
        ingredientColorHex: ing.colorHex,
        ingredientIconKey: ing.iconKey,
        quantity: Number(ri.quantity),
        unit: ri.unit as MeasurementUnit,
        displayOrder: ri.displayOrder,
        preparationNote: ri.preparationNote,
        ingredient: ing,
      };
    });

  const mappedSteps: RecipeStepDTO[] = (row.steps ?? [])
    .slice()
    .sort((a, b) => a.stepNumber - b.stepNumber)
    .map((step) => ({
      id: step.id,
      stepNumber: step.stepNumber,
      instructions: step.instructions,
      durationMinutes: step.durationMinutes,
    }));

  const nutrition = calculateRecipeNutrition(
    mappedIngredients.map((ri) => ({
      ingredient: ri.ingredient,
      quantity: ri.quantity,
      unit: ri.unit,
    })),
    row.servings
  );

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    servings: row.servings,
    prepMinutes: row.prepMinutes,
    cookMinutes: row.cookMinutes,
    difficulty: row.difficulty as RecipeDifficulty,
    category: row.category as RecipeCategory,
    imagePath: row.imagePath,
    ownerId: row.ownerId,
    ownerName: row.owner?.name ?? null,
    isPublic: row.isPublic,
    priceCents: row.priceCents,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ingredients: mappedIngredients,
    steps: mappedSteps,
    nutrition,
  };
}

export function mapOrderRow(row: {
  id: string;
  orderNumber: string;
  customerId: string;
  customer: { name: string; email: string } | null;
  recipeId: string | null;
  cookId: string | null;
  cook?: { name: string } | null;
  deliveryPartnerId: string | null;
  deliveryPartner?: { name: string } | null;
  status: string;
  servings: number;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  deliveryAddress: string;
  customerNotes: string | null;
  recipeSnapshotJson: unknown;
  createdAt: Date;
  updatedAt: Date;
  events?: Array<{
    id: string;
    status: string;
    actorId: string | null;
    actorName: string;
    actorRole: string;
    note: string | null;
    createdAt: Date;
  }>;
  payment?: {
    id: string;
    method: string;
    status: string;
    amountCents: number;
    currency: string;
    referenceCode: string;
    isSimulated: boolean;
    paidAt: Date | null;
  } | null;
  delivery?: {
    id: string;
    deliveryPartnerId: string | null;
    deliveryPartner?: { name: string } | null;
    status: string;
    pickupNote: string | null;
    dropoffAddress: string;
    assignedAt: Date | null;
    pickedUpAt: Date | null;
    outForDeliveryAt: Date | null;
    deliveredAt: Date | null;
  } | null;
}): OrderDTO {
  const events: OrderEventDTO[] = (row.events ?? [])
    .slice()
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .map((ev) => ({
      id: ev.id,
      status: ev.status as OrderStatus,
      actorId: ev.actorId,
      actorName: ev.actorName,
      actorRole: ev.actorRole as UserRole,
      note: ev.note,
      createdAt: ev.createdAt.toISOString(),
    }));

  return {
    id: row.id,
    orderNumber: row.orderNumber,
    customerId: row.customerId,
    customerName: row.customer?.name ?? "Customer",
    customerEmail: row.customer?.email ?? "",
    recipeId: row.recipeId,
    cookId: row.cookId,
    cookName: row.cook?.name ?? null,
    deliveryPartnerId: row.deliveryPartnerId,
    deliveryPartnerName: row.deliveryPartner?.name ?? null,
    status: row.status as OrderStatus,
    servings: row.servings,
    subtotalCents: row.subtotalCents,
    deliveryFeeCents: row.deliveryFeeCents,
    totalCents: row.totalCents,
    deliveryAddress: row.deliveryAddress,
    customerNotes: row.customerNotes,
    recipeSnapshot: row.recipeSnapshotJson as OrderRecipeSnapshot,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    events,
    payment: row.payment
      ? {
          id: row.payment.id,
          method: row.payment.method as PaymentMethod,
          status: row.payment.status as PaymentStatus,
          amountCents: row.payment.amountCents,
          currency: row.payment.currency,
          referenceCode: row.payment.referenceCode,
          isSimulated: row.payment.isSimulated,
          paidAt: row.payment.paidAt ? row.payment.paidAt.toISOString() : null,
        }
      : null,
    delivery: row.delivery
      ? {
          id: row.delivery.id,
          deliveryPartnerId: row.delivery.deliveryPartnerId,
          deliveryPartnerName: row.delivery.deliveryPartner?.name ?? null,
          status: row.delivery.status as DeliveryStatus,
          pickupNote: row.delivery.pickupNote,
          dropoffAddress: row.delivery.dropoffAddress,
          assignedAt: row.delivery.assignedAt
            ? row.delivery.assignedAt.toISOString()
            : null,
          pickedUpAt: row.delivery.pickedUpAt
            ? row.delivery.pickedUpAt.toISOString()
            : null,
          outForDeliveryAt: row.delivery.outForDeliveryAt
            ? row.delivery.outForDeliveryAt.toISOString()
            : null,
          deliveredAt: row.delivery.deliveredAt
            ? row.delivery.deliveredAt.toISOString()
            : null,
        }
      : null,
  };
}
