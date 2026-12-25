export type UserRole = "CUSTOMER" | "COOK" | "DELIVERY_PARTNER" | "ADMIN";

export type OrderStatus =
  | "PLACED"
  | "ACCEPTED"
  | "COOKING"
  | "COOKING_COMPLETED"
  | "READY_FOR_PICKUP"
  | "ASSIGNED_TO_DELIVERY"
  | "PICKED_UP"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentMethod = "ONLINE_PAYMENT" | "CASH_ON_DELIVERY";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "COLLECTED";
export type DeliveryStatus =
  | "UNASSIGNED"
  | "ASSIGNED"
  | "PICKED_UP"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED";

export type MeasurementUnit =
  | "g"
  | "kg"
  | "ml"
  | "l"
  | "cup"
  | "tbsp"
  | "tsp"
  | "piece"
  | "oz";

export type RecipeCategory =
  | "breakfast"
  | "lunch"
  | "dinner"
  | "snack"
  | "dessert"
  | "beverage";

export type RecipeDifficulty = "easy" | "moderate" | "challenging";

/** Safe public user representation (NEVER includes passwordHash). */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  phone: string | null;
  address: string | null;
  createdAt: string;
}

export interface IngredientDTO {
  id: string;
  name: string;
  normalizedName: string;
  category: string;
  defaultUnit: MeasurementUnit;
  active: boolean;
  iconKey: string | null;
  colorHex: string;
  pricePerUnitCents: number;
  isDemoData: boolean;
  gramsPerPiece: number | null;
  gramsPerCup: number | null;
  densityGPerMl: number | null;
  nutritionReferenceAmount: number | null;
  nutritionReferenceUnit: MeasurementUnit | null;
  calories: number | null;
  proteinGrams: number | null;
  carbsGrams: number | null;
  fatGrams: number | null;
  fiberGrams: number | null;
  sugarGrams: number | null;
  sodiumMilligrams: number | null;
  nutritionSource: string | null;
  nutritionSourceRef: string | null;
  nutritionVerified: boolean;
}

export interface NutritionBreakdown {
  calories: number | null;
  proteinGrams: number | null;
  carbsGrams: number | null;
  fatGrams: number | null;
  fiberGrams: number | null;
  sugarGrams: number | null;
  sodiumMilligrams: number | null;
}

export interface RecipeNutritionResult {
  total: NutritionBreakdown;
  perServing: NutritionBreakdown;
  servings: number;
  isComplete: boolean;
  missingIngredients: Array<{
    ingredientId: string;
    name: string;
    reason: string;
  }>;
  estimatedPriceCents: number;
  breakdown: Array<{
    ingredientId: string;
    name: string;
    quantity: number;
    unit: MeasurementUnit;
    convertedGramsOrRef: number | null;
    calories: number | null;
    proteinGrams: number | null;
    carbsGrams: number | null;
    fatGrams: number | null;
    estimatedCostCents: number;
  }>;
}

export interface RecipeIngredientDTO {
  id: string;
  ingredientId: string;
  ingredientName: string;
  ingredientCategory: string;
  ingredientColorHex: string;
  ingredientIconKey: string | null;
  quantity: number;
  unit: MeasurementUnit;
  displayOrder: number;
  preparationNote: string | null;
  ingredient: IngredientDTO;
}

export interface RecipeStepDTO {
  id: string;
  stepNumber: number;
  instructions: string;
  durationMinutes: number | null;
}

export interface RecipeDTO {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  servings: number;
  prepMinutes: number;
  cookMinutes: number | null;
  difficulty: RecipeDifficulty;
  category: RecipeCategory;
  imagePath: string | null;
  ownerId: string | null;
  ownerName: string | null;
  isPublic: boolean;
  priceCents: number;
  createdAt: string;
  updatedAt: string;
  ingredients: RecipeIngredientDTO[];
  steps: RecipeStepDTO[];
  nutrition: RecipeNutritionResult;
}

export interface OrderRecipeSnapshot {
  recipeId: string | null;
  title: string;
  category: string;
  difficulty: string;
  servings: number;
  imagePath: string | null;
  ingredients: Array<{
    ingredientId: string;
    name: string;
    quantity: number;
    unit: MeasurementUnit;
    preparationNote: string | null;
  }>;
  steps: Array<{
    stepNumber: number;
    instructions: string;
    durationMinutes: number | null;
  }>;
  nutritionPerServing: NutritionBreakdown;
  nutritionTotal: NutritionBreakdown;
  capturedAt: string;
}

export interface OrderEventDTO {
  id: string;
  status: OrderStatus;
  actorId: string | null;
  actorName: string;
  actorRole: UserRole;
  note: string | null;
  createdAt: string;
}

export interface PaymentDTO {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amountCents: number;
  currency: string;
  referenceCode: string;
  isSimulated: boolean;
  paidAt: string | null;
}

export interface DeliveryDTO {
  id: string;
  deliveryPartnerId: string | null;
  deliveryPartnerName: string | null;
  status: DeliveryStatus;
  pickupNote: string | null;
  dropoffAddress: string;
  assignedAt: string | null;
  pickedUpAt: string | null;
  outForDeliveryAt: string | null;
  deliveredAt: string | null;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  recipeId: string | null;
  cookId: string | null;
  cookName: string | null;
  deliveryPartnerId: string | null;
  deliveryPartnerName: string | null;
  status: OrderStatus;
  servings: number;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  deliveryAddress: string;
  customerNotes: string | null;
  recipeSnapshot: OrderRecipeSnapshot;
  createdAt: string;
  updatedAt: string;
  events: OrderEventDTO[];
  payment: PaymentDTO | null;
  delivery: DeliveryDTO | null;
}
