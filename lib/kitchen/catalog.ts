import type { IngredientDTO } from "@/types/domain";

export type StationId = "pantry" | "cutting" | "mixing" | "cooking" | "plating";
export type CameraViewId = "overview" | StationId;

export type PrepAction =
  | "chop"
  | "slice"
  | "dice"
  | "halve"
  | "quarter"
  | "trim"
  | "mince"
  | "measure"
  | "pour";

export type PrepState =
  | "whole"
  | "chopped"
  | "sliced"
  | "diced"
  | "halved"
  | "quartered"
  | "trimmed"
  | "minced"
  | "measured"
  | "poured";

export type CookMethod = "sear" | "saute" | "boil" | "simmer" | "toast" | "warm";
export type CookState = "raw" | "cooking" | "cooked" | "seared";

export type ContainerId =
  | "prep_bowl"
  | "mixing_bowl"
  | "frying_pan"
  | "saucepan"
  | "cooking_pot"
  | "serving_plate"
  | "serving_bowl";

export type KitchenToolId =
  | "chef_knife"
  | "paring_knife"
  | "cutting_board"
  | "mixing_bowl"
  | "prep_bowl"
  | "measuring_cup"
  | "measuring_spoon"
  | "whisk"
  | "wooden_spoon"
  | "spatula"
  | "tongs"
  | "ladle"
  | "frying_pan"
  | "saucepan"
  | "cooking_pot"
  | "serving_plate"
  | "serving_bowl"
  | "garnish_tweezers";

export type IngredientCategoryGroup =
  | "vegetable"
  | "leafy_green"
  | "fruit"
  | "grain"
  | "legume"
  | "meat"
  | "fish"
  | "dairy"
  | "egg"
  | "sauce"
  | "liquid"
  | "spice"
  | "powder"
  | "granular"
  | "prepared";

export type VisualArchetype =
  | "quinoa"
  | "rice"
  | "oats"
  | "tortilla"
  | "bread"
  | "chicken"
  | "salmon"
  | "egg"
  | "chickpeas"
  | "yogurt"
  | "milk_bottle"
  | "feta"
  | "spinach"
  | "tomato"
  | "onion"
  | "sweet_potato"
  | "broccoli"
  | "cucumber"
  | "berries"
  | "banana"
  | "avocado"
  | "oil_bottle"
  | "spice_jar"
  | "carrot"
  | "generic_round"
  | "generic_cube"
  | "generic_leaf"
  | "generic_liquid";

export type GarnishId =
  | "micro_herbs"
  | "lemon_wedge"
  | "toasted_sesame"
  | "herb_oil"
  | "flaky_salt"
  | "cracked_pepper";

export interface KitchenIngredientDef {
  key: string;
  displayName: string;
  group: IngredientCategoryGroup;
  visual: VisualArchetype;
  primaryColor: string;
  innerColor: string;
  cookedColor: string;
  roughness: number;
  metalness: number;
  scale: number;
  canCut: boolean;
  canCook: boolean;
  canMix: boolean;
  canPour: boolean;
  canMeasure: boolean;
  canGarnish: boolean;
  prepActions: readonly PrepAction[];
  cookMethods: readonly CookMethod[];
  preferredKnife: "chef_knife" | "paring_knife" | null;
  preferredCookware: "frying_pan" | "saucepan" | "cooking_pot" | null;
  recommendedStation: StationId;
  stateDescriptions: Partial<Record<PrepState, string>>;
}

export interface KitchenToolDef {
  id: KitchenToolId;
  name: string;
  shortName: string;
  kind: "knife" | "surface" | "bowl" | "measuring" | "utensil" | "cookware" | "plating";
  station: StationId;
  position: [number, number, number];
  description: string;
  usageHint: string;
  supportedPrepActions?: readonly PrepAction[];
  supportsMixing?: boolean;
  supportsCooking?: boolean;
  supportsPlating?: boolean;
  isContainer?: boolean;
}

export interface StationDef {
  id: StationId;
  label: string;
  shortLabel: string;
  subtitle: string;
  accentColor: string;
  worldCenter: [number, number, number];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  acceptsContainers: readonly ContainerId[];
  slotPositions: readonly [number, number, number][];
}

export interface GarnishDef {
  id: GarnishId;
  label: string;
  color: string;
  secondaryColor: string;
  description: string;
}

export const PREP_ACTION_META: Record<
  PrepAction,
  { label: string; verb: string; resultingState: PrepState; requiresKnife: boolean; requiresMeasureTool: boolean }
> = {
  chop: { label: "Chop", verb: "Chopping", resultingState: "chopped", requiresKnife: true, requiresMeasureTool: false },
  slice: { label: "Slice", verb: "Slicing", resultingState: "sliced", requiresKnife: true, requiresMeasureTool: false },
  dice: { label: "Dice", verb: "Dicing", resultingState: "diced", requiresKnife: true, requiresMeasureTool: false },
  halve: { label: "Halve", verb: "Halving", resultingState: "halved", requiresKnife: true, requiresMeasureTool: false },
  quarter: { label: "Quarter", verb: "Quartering", resultingState: "quartered", requiresKnife: true, requiresMeasureTool: false },
  trim: { label: "Trim", verb: "Trimming", resultingState: "trimmed", requiresKnife: true, requiresMeasureTool: false },
  mince: { label: "Mince", verb: "Mincing", resultingState: "minced", requiresKnife: true, requiresMeasureTool: false },
  measure: { label: "Measure", verb: "Measuring", resultingState: "measured", requiresKnife: false, requiresMeasureTool: true },
  pour: { label: "Pour", verb: "Pouring", resultingState: "poured", requiresKnife: false, requiresMeasureTool: false },
};

export const COOK_METHOD_META: Record<
  CookMethod,
  { label: string; targetState: CookState; durationMs: number; recommendedHeat: 1 | 2 | 3 }
> = {
  sear: { label: "Sear", targetState: "seared", durationMs: 3600, recommendedHeat: 3 },
  saute: { label: "Sauté", targetState: "cooked", durationMs: 3000, recommendedHeat: 2 },
  boil: { label: "Boil", targetState: "cooked", durationMs: 3200, recommendedHeat: 3 },
  simmer: { label: "Simmer", targetState: "cooked", durationMs: 3400, recommendedHeat: 1 },
  toast: { label: "Toast", targetState: "seared", durationMs: 2600, recommendedHeat: 2 },
  warm: { label: "Warm", targetState: "cooked", durationMs: 2200, recommendedHeat: 1 },
};

/**
 * Panoramic L-style professional kitchen layout (X axis from -4.2 to +4.2).
 */
export const KITCHEN_STATIONS: Record<StationId, StationDef> = {
  pantry: {
    id: "pantry",
    label: "Pantry & Storage",
    shortLabel: "Pantry",
    subtitle: "Fresh crates, dry grains, oils & spice jars",
    accentColor: "#b8895a",
    worldCenter: [-3.1, 1.0, -0.5],
    cameraPosition: [-3.3, 3.0, 4.1],
    cameraTarget: [-2.8, 1.45, -0.9],
    acceptsContainers: [],
    slotPositions: [
      [-3.55, 1.04, 0.25],
      [-3.05, 1.04, 0.25],
      [-3.55, 1.04, -0.25],
      [-3.05, 1.04, -0.25],
      [-3.3, 1.04, 0.6],
    ],
  },
  cutting: {
    id: "cutting",
    label: "Cutting & Prep",
    shortLabel: "Cutting",
    subtitle: "Walnut butcher block, chef & paring knives",
    accentColor: "#c84b31",
    worldCenter: [-1.7, 0.96, 0.1],
    cameraPosition: [-1.75, 2.55, 2.75],
    cameraTarget: [-1.7, 0.98, 0.08],
    acceptsContainers: ["prep_bowl"],
    slotPositions: [
      [-1.7, 1.01, 0.1],
      [-2.08, 1.01, 0.18],
      [-1.32, 1.01, 0.22],
      [-1.7, 1.01, -0.24],
      [-1.12, 1.02, -0.25],
    ],
  },
  mixing: {
    id: "mixing",
    label: "Mixing & Measuring",
    shortLabel: "Mixing",
    subtitle: "Ceramic bowls, whisk, wooden spoon & measures",
    accentColor: "#2a6041",
    worldCenter: [-0.05, 0.96, 0.12],
    cameraPosition: [-0.05, 2.55, 2.8],
    cameraTarget: [-0.05, 1.02, 0.08],
    acceptsContainers: ["mixing_bowl", "prep_bowl"],
    slotPositions: [
      [-0.12, 1.12, 0.08],
      [0.12, 1.12, 0.02],
      [-0.02, 1.15, -0.1],
      [0.06, 1.15, 0.18],
      [-0.65, 1.02, 0.35],
    ],
  },
  cooking: {
    id: "cooking",
    label: "Cooking Range",
    shortLabel: "Cooking",
    subtitle: "Dual induction burners, skillet, saucepan & pot",
    accentColor: "#d48c20",
    worldCenter: [1.65, 0.96, 0.08],
    cameraPosition: [1.65, 2.7, 3.0],
    cameraTarget: [1.65, 1.05, 0.04],
    acceptsContainers: ["frying_pan", "saucepan", "cooking_pot"],
    slotPositions: [
      [1.35, 1.07, 0.12],
      [1.56, 1.07, 0.06],
      [1.28, 1.07, -0.08],
      [1.98, 1.18, -0.24],
      [2.02, 1.18, 0.25],
    ],
  },
  plating: {
    id: "plating",
    label: "Plating & Garnish",
    shortLabel: "Plating",
    subtitle: "Marble slab, stoneware plate, deep bowl & garnishes",
    accentColor: "#4c6f8e",
    worldCenter: [3.35, 0.96, 0.1],
    cameraPosition: [3.35, 2.45, 2.75],
    cameraTarget: [3.3, 1.02, 0.08],
    acceptsContainers: ["serving_plate", "serving_bowl"],
    slotPositions: [
      [3.12, 1.03, 0.14],
      [3.38, 1.03, 0.04],
      [3.24, 1.04, -0.08],
      [3.04, 1.04, -0.04],
      [3.36, 1.05, 0.22],
    ],
  },
};

export const OVERVIEW_CAMERA = {
  position: [0.05, 3.25, 6.85] as [number, number, number],
  target: [0.05, 1.1, -0.1] as [number, number, number],
};

export const KITCHEN_STATION_ORDER: readonly StationId[] = [
  "pantry",
  "cutting",
  "mixing",
  "cooking",
  "plating",
];

export const KITCHEN_TOOLS: Record<KitchenToolId, KitchenToolDef> = {
  chef_knife: {
    id: "chef_knife",
    name: "Chef's Knife",
    shortName: "Chef Knife",
    kind: "knife",
    station: "cutting",
    position: [-1.7, 1.0, -0.45],
    description: "Versatile 8-inch blade for chopping, slicing, dicing, and mincing.",
    usageHint: "Select cuttable items on the Cutting Board to chop, slice, dice, or mince.",
    supportedPrepActions: ["chop", "slice", "dice", "halve", "quarter", "mince"],
  },
  paring_knife: {
    id: "paring_knife",
    name: "Paring Knife",
    shortName: "Paring Knife",
    kind: "knife",
    station: "cutting",
    position: [-1.18, 1.0, -0.46],
    description: "Precision blade ideal for trimming, halving, and quartering small produce.",
    usageHint: "Best for cherry tomatoes, berries, cucumber, and trimming broccoli.",
    supportedPrepActions: ["trim", "halve", "quarter", "slice", "mince"],
  },
  cutting_board: {
    id: "cutting_board",
    name: "Walnut Cutting Board",
    shortName: "Cutting Board",
    kind: "surface",
    station: "cutting",
    position: [-1.7, 0.96, 0.08],
    description: "Heavy end-grain preparation surface for all knife work.",
    usageHint: "Place raw produce, proteins, or bread here before cutting.",
  },
  prep_bowl: {
    id: "prep_bowl",
    name: "Prep Bowl",
    shortName: "Prep Bowl",
    kind: "bowl",
    station: "cutting",
    position: [-0.95, 0.96, -0.26],
    description: "Small stoneware mise-en-place bowl for holding prepped ingredients.",
    usageHint: "Transfer cut ingredients here or combine small dressings.",
    supportsMixing: true,
    isContainer: true,
  },
  mixing_bowl: {
    id: "mixing_bowl",
    name: "Ceramic Mixing Bowl",
    shortName: "Mixing Bowl",
    kind: "bowl",
    station: "mixing",
    position: [0.0, 0.95, 0.06],
    description: "Deep speckled stoneware bowl for tossing salads, grains, and batters.",
    usageHint: "Add 2+ mixable ingredients, then stir with the Whisk or Wooden Spoon.",
    supportsMixing: true,
    isContainer: true,
  },
  measuring_cup: {
    id: "measuring_cup",
    name: "Measuring Cup",
    shortName: "Measure Cup",
    kind: "measuring",
    station: "mixing",
    position: [-0.56, 0.96, -0.26],
    description: "Graduated glass measure for grains, milk, yogurt, and volume ingredients.",
    usageHint: "Use on measurable solids or liquids to verify quantity.",
    supportedPrepActions: ["measure", "pour"],
  },
  measuring_spoon: {
    id: "measuring_spoon",
    name: "Measuring Spoons",
    shortName: "Measure Spoon",
    kind: "measuring",
    station: "mixing",
    position: [-0.54, 0.96, 0.36],
    description: "Brass spoon set for oils, spices, seeds, and fine seasonings.",
    usageHint: "Measure exact tbsp/tsp portions for oils and spices.",
    supportedPrepActions: ["measure", "pour"],
  },
  whisk: {
    id: "whisk",
    name: "Balloon Whisk",
    shortName: "Whisk",
    kind: "utensil",
    station: "mixing",
    position: [0.58, 0.96, -0.28],
    description: "Stainless whisk for blending yogurt, eggs, oils, and dressings.",
    usageHint: "Use at the Mixing Station to emulsify or thoroughly blend bowl ingredients.",
    supportsMixing: true,
  },
  wooden_spoon: {
    id: "wooden_spoon",
    name: "Wooden Spoon",
    shortName: "Wood Spoon",
    kind: "utensil",
    station: "mixing",
    position: [0.56, 0.96, 0.3],
    description: "Carved beechwood spoon for folding grains, greens, and stirring sauces.",
    usageHint: "Stir mixtures in bowls or gently turn simmering dishes.",
    supportsMixing: true,
    supportsCooking: true,
  },
  frying_pan: {
    id: "frying_pan",
    name: "Cast-Iron Frying Pan",
    shortName: "Frying Pan",
    kind: "cookware",
    station: "cooking",
    position: [1.32, 0.96, 0.14],
    description: "Heavy skillet for high-heat searing, sautéing, and toasting.",
    usageHint: "Ideal for salmon, chicken, eggs, broccoli, tortillas, and bread.",
    supportsCooking: true,
    isContainer: true,
  },
  saucepan: {
    id: "saucepan",
    name: "Copper Saucepan",
    shortName: "Saucepan",
    kind: "cookware",
    station: "cooking",
    position: [2.04, 0.96, -0.26],
    description: "Medium saucepan for simmering sauces, warming grains, and poaching.",
    usageHint: "Ideal for warming quinoa, rice, milk, and herb reductions.",
    supportsCooking: true,
    isContainer: true,
  },
  cooking_pot: {
    id: "cooking_pot",
    name: "Dutch Oven Pot",
    shortName: "Cooking Pot",
    kind: "cookware",
    station: "cooking",
    position: [2.04, 0.96, 0.28],
    description: "Enameled stockpot for boiling grains, oats, legumes, and hearty stews.",
    usageHint: "Great for boiling rice, oats, chickpeas, or sweet potato.",
    supportsCooking: true,
    isContainer: true,
  },
  spatula: {
    id: "spatula",
    name: "Silicone Spatula",
    shortName: "Spatula",
    kind: "utensil",
    station: "cooking",
    position: [1.0, 0.96, -0.45],
    description: "Flexible turner for flipping fillets, folding eggs, and scraping bowls.",
    usageHint: "Turn or stir food inside the Frying Pan or transfer to Plating.",
    supportsCooking: true,
    supportsMixing: true,
    supportsPlating: true,
  },
  tongs: {
    id: "tongs",
    name: "Steel Tongs",
    shortName: "Tongs",
    kind: "utensil",
    station: "cooking",
    position: [1.38, 0.96, -0.48],
    description: "Spring-loaded precision tongs for turning proteins and greens.",
    usageHint: "Turn food while searing or transfer finished pieces to the plate.",
    supportsCooking: true,
    supportsPlating: true,
  },
  ladle: {
    id: "ladle",
    name: "Soup Ladle",
    shortName: "Ladle",
    kind: "utensil",
    station: "cooking",
    position: [1.76, 0.96, -0.52],
    description: "Deep steel ladle for transferring grains, sauces, and stews.",
    usageHint: "Scoop warm mixtures from Saucepan or Pot into a Serving Bowl.",
    supportsCooking: true,
    supportsPlating: true,
  },
  serving_plate: {
    id: "serving_plate",
    name: "Stoneware Plate",
    shortName: "Serving Plate",
    kind: "plating",
    station: "plating",
    position: [3.2, 0.96, 0.14],
    description: "Wide matte ceramic dinner plate for composed editorial plating.",
    usageHint: "Transfer finished components here, arrange layout, and garnish.",
    supportsPlating: true,
    isContainer: true,
  },
  serving_bowl: {
    id: "serving_bowl",
    name: "Deep Serving Bowl",
    shortName: "Serving Bowl",
    kind: "plating",
    station: "plating",
    position: [3.62, 0.96, -0.34],
    description: "Curved stoneware bowl for grain bowls, oats, and saucy dishes.",
    usageHint: "Choose as your final vessel for bowls and warm mixtures.",
    supportsPlating: true,
    isContainer: true,
  },
  garnish_tweezers: {
    id: "garnish_tweezers",
    name: "Plating Tweezers",
    shortName: "Tweezers",
    kind: "plating",
    station: "plating",
    position: [2.76, 0.96, 0.36],
    description: "Fine angled tweezers for placing micro-herbs, seeds, and delicate garnishes.",
    usageHint: "Add final garnish accents onto your plated creation.",
    supportsPlating: true,
  },
};

export const KITCHEN_TOOL_LIST: readonly KitchenToolDef[] = Object.values(KITCHEN_TOOLS);

export const GARNISH_OPTIONS: readonly GarnishDef[] = [
  {
    id: "micro_herbs",
    label: "Micro Herbs",
    color: "#3f8c4f",
    secondaryColor: "#63b36d",
    description: "Fresh basil & parsley micro-greens scattered artfully.",
  },
  {
    id: "lemon_wedge",
    label: "Charred Lemon",
    color: "#f1cf4d",
    secondaryColor: "#b88a1e",
    description: "Caramelized citrus wedge placed along the rim.",
  },
  {
    id: "toasted_sesame",
    label: "Toasted Seeds",
    color: "#d9b97e",
    secondaryColor: "#755233",
    description: "Golden sesame & chia crunch across the top.",
  },
  {
    id: "herb_oil",
    label: "Herb Oil Drizzle",
    color: "#7ea134",
    secondaryColor: "#b7cf5b",
    description: "Vibrant emerald finishing ring drizzled around the dish.",
  },
  {
    id: "flaky_salt",
    label: "Flaky Sea Salt",
    color: "#f8f6f2",
    secondaryColor: "#dfd9ce",
    description: "Delicate mineral pyramid crystals for crisp finish.",
  },
  {
    id: "cracked_pepper",
    label: "Cracked Pepper",
    color: "#2b2724",
    secondaryColor: "#594f47",
    description: "Coarse aromatic black pepper flecks.",
  },
];

/**
 * Rich ingredient-specific definitions matching every seeded PostgreSQL ingredient,
 * plus sensible fallbacks by category for any custom admin-created ingredient.
 */
const EXACT_DEFS: Record<string, Partial<KitchenIngredientDef>> = {
  "quinoa, cooked": {
    group: "grain",
    visual: "quinoa",
    primaryColor: "#d8c499",
    innerColor: "#eadbb8",
    cookedColor: "#c8a96e",
    roughness: 0.86,
    scale: 1.0,
    canCut: false,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: true,
    prepActions: ["measure"],
    cookMethods: ["warm", "saute", "boil"],
    preferredKnife: null,
    preferredCookware: "saucepan",
    recommendedStation: "mixing",
  },
  "brown rice, cooked": {
    group: "grain",
    visual: "rice",
    primaryColor: "#c9a87c",
    innerColor: "#e2cbb0",
    cookedColor: "#b88d59",
    roughness: 0.84,
    scale: 1.0,
    canCut: false,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: true,
    prepActions: ["measure"],
    cookMethods: ["warm", "boil", "saute"],
    preferredKnife: null,
    preferredCookware: "cooking_pot",
    recommendedStation: "mixing",
  },
  "rolled oats": {
    group: "granular",
    visual: "oats",
    primaryColor: "#e3d1ae",
    innerColor: "#f2e5cb",
    cookedColor: "#d6bb89",
    roughness: 0.9,
    scale: 1.0,
    canCut: false,
    canCook: true,
    canMix: true,
    canPour: true,
    canMeasure: true,
    prepActions: ["measure", "pour"],
    cookMethods: ["simmer", "boil", "toast"],
    preferredKnife: null,
    preferredCookware: "cooking_pot",
    recommendedStation: "mixing",
  },
  "whole-grain tortilla": {
    group: "prepared",
    visual: "tortilla",
    primaryColor: "#d1a970",
    innerColor: "#e3c494",
    cookedColor: "#9c6d36",
    roughness: 0.8,
    scale: 1.05,
    canCut: true,
    canCook: true,
    canMix: false,
    canPour: false,
    canMeasure: false,
    prepActions: ["halve", "quarter", "slice"],
    cookMethods: ["toast", "warm"],
    preferredKnife: "chef_knife",
    preferredCookware: "frying_pan",
    recommendedStation: "cutting",
  },
  "sourdough bread": {
    group: "prepared",
    visual: "bread",
    primaryColor: "#be8f52",
    innerColor: "#efe2ca",
    cookedColor: "#8c5c26",
    roughness: 0.82,
    scale: 1.0,
    canCut: true,
    canCook: true,
    canMix: false,
    canPour: false,
    canMeasure: false,
    prepActions: ["slice", "dice", "halve"],
    cookMethods: ["toast"],
    preferredKnife: "chef_knife",
    preferredCookware: "frying_pan",
    recommendedStation: "cutting",
  },
  "chicken breast, grilled": {
    group: "meat",
    visual: "chicken",
    primaryColor: "#e4b292",
    innerColor: "#f4ded0",
    cookedColor: "#b87442",
    roughness: 0.56,
    scale: 1.08,
    canCut: true,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: false,
    prepActions: ["slice", "dice", "chop", "trim"],
    cookMethods: ["sear", "saute", "warm"],
    preferredKnife: "chef_knife",
    preferredCookware: "frying_pan",
    recommendedStation: "cutting",
  },
  "salmon fillet": {
    group: "fish",
    visual: "salmon",
    primaryColor: "#eb896e",
    innerColor: "#f6a992",
    cookedColor: "#d97754",
    roughness: 0.4,
    scale: 1.12,
    canCut: true,
    canCook: true,
    canMix: false,
    canPour: false,
    canMeasure: false,
    prepActions: ["slice", "trim", "halve"],
    cookMethods: ["sear", "saute"],
    preferredKnife: "chef_knife",
    preferredCookware: "frying_pan",
    recommendedStation: "cooking",
  },
  "pasture egg": {
    group: "egg",
    visual: "egg",
    primaryColor: "#f4e6cc",
    innerColor: "#f5b82e",
    cookedColor: "#f3c94c",
    roughness: 0.36,
    scale: 0.96,
    canCut: true,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: false,
    prepActions: ["halve", "quarter", "chop"],
    cookMethods: ["saute", "boil", "sear"],
    preferredKnife: "paring_knife",
    preferredCookware: "frying_pan",
    recommendedStation: "mixing",
  },
  "roasted chickpeas": {
    group: "legume",
    visual: "chickpeas",
    primaryColor: "#d39c4c",
    innerColor: "#e6be78",
    cookedColor: "#a86d28",
    roughness: 0.78,
    scale: 1.0,
    canCut: false,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: true,
    prepActions: ["measure"],
    cookMethods: ["toast", "saute", "simmer"],
    preferredKnife: null,
    preferredCookware: "frying_pan",
    recommendedStation: "mixing",
  },
  "greek yogurt": {
    group: "dairy",
    visual: "yogurt",
    primaryColor: "#f7f3eb",
    innerColor: "#fffdf9",
    cookedColor: "#ede5d8",
    roughness: 0.32,
    scale: 1.0,
    canCut: false,
    canCook: false,
    canMix: true,
    canPour: true,
    canMeasure: true,
    prepActions: ["measure", "pour"],
    cookMethods: [],
    preferredKnife: null,
    preferredCookware: null,
    recommendedStation: "mixing",
  },
  "whole milk": {
    group: "liquid",
    visual: "milk_bottle",
    primaryColor: "#f5f1e6",
    innerColor: "#ffffff",
    cookedColor: "#ede4d3",
    roughness: 0.22,
    scale: 1.0,
    canCut: false,
    canCook: true,
    canMix: true,
    canPour: true,
    canMeasure: true,
    prepActions: ["measure", "pour"],
    cookMethods: ["warm", "simmer"],
    preferredKnife: null,
    preferredCookware: "saucepan",
    recommendedStation: "mixing",
  },
  "feta cheese": {
    group: "dairy",
    visual: "feta",
    primaryColor: "#f2ece1",
    innerColor: "#fffaf2",
    cookedColor: "#e2d4bc",
    roughness: 0.72,
    scale: 0.96,
    canCut: true,
    canCook: false,
    canMix: true,
    canPour: false,
    canMeasure: true,
    prepActions: ["dice", "chop", "halve", "measure"],
    cookMethods: [],
    preferredKnife: "paring_knife",
    preferredCookware: null,
    recommendedStation: "cutting",
  },
  "baby spinach": {
    group: "leafy_green",
    visual: "spinach",
    primaryColor: "#3a7d44",
    innerColor: "#4ea15a",
    cookedColor: "#26512c",
    roughness: 0.65,
    scale: 1.04,
    canCut: true,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: true,
    canGarnish: true,
    prepActions: ["chop", "trim", "measure"],
    cookMethods: ["saute", "warm"],
    preferredKnife: "chef_knife",
    preferredCookware: "frying_pan",
    recommendedStation: "cutting",
  },
  "cherry tomatoes": {
    group: "vegetable",
    visual: "tomato",
    primaryColor: "#c84b31",
    innerColor: "#e67c5c",
    cookedColor: "#9c301c",
    roughness: 0.3,
    scale: 1.0,
    canCut: true,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: true,
    prepActions: ["slice", "dice", "halve", "quarter"],
    cookMethods: ["saute", "sear", "simmer"],
    preferredKnife: "paring_knife",
    preferredCookware: "frying_pan",
    recommendedStation: "cutting",
  },
  "red onion": {
    group: "vegetable",
    visual: "onion",
    primaryColor: "#8f4f6b",
    innerColor: "#e8cdd9",
    cookedColor: "#7a4d3a",
    roughness: 0.45,
    scale: 1.02,
    canCut: true,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: false,
    prepActions: ["slice", "dice", "chop", "halve", "mince"],
    cookMethods: ["saute", "sear", "simmer"],
    preferredKnife: "chef_knife",
    preferredCookware: "frying_pan",
    recommendedStation: "cutting",
  },
  "sweet potato": {
    group: "vegetable",
    visual: "sweet_potato",
    primaryColor: "#c86d35",
    innerColor: "#f09848",
    cookedColor: "#9f4d1d",
    roughness: 0.72,
    scale: 1.06,
    canCut: true,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: false,
    prepActions: ["dice", "slice", "chop", "halve", "trim"],
    cookMethods: ["sear", "boil", "saute"],
    preferredKnife: "chef_knife",
    preferredCookware: "cooking_pot",
    recommendedStation: "cutting",
  },
  "tenderstem broccoli": {
    group: "vegetable",
    visual: "broccoli",
    primaryColor: "#2e6b3e",
    innerColor: "#5b9e56",
    cookedColor: "#224a2b",
    roughness: 0.68,
    scale: 1.06,
    canCut: true,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: false,
    prepActions: ["trim", "chop", "halve"],
    cookMethods: ["sear", "saute", "boil"],
    preferredKnife: "chef_knife",
    preferredCookware: "frying_pan",
    recommendedStation: "cutting",
  },
  cucumber: {
    group: "vegetable",
    visual: "cucumber",
    primaryColor: "#4f8d4e",
    innerColor: "#cde8b8",
    cookedColor: "#3f703e",
    roughness: 0.42,
    scale: 1.04,
    canCut: true,
    canCook: false,
    canMix: true,
    canPour: false,
    canMeasure: false,
    prepActions: ["slice", "dice", "halve", "trim"],
    cookMethods: [],
    preferredKnife: "chef_knife",
    preferredCookware: null,
    recommendedStation: "cutting",
  },
  "mixed berries": {
    group: "fruit",
    visual: "berries",
    primaryColor: "#6a395b",
    innerColor: "#b83b64",
    cookedColor: "#4a1f3c",
    roughness: 0.34,
    scale: 1.0,
    canCut: true,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: true,
    canGarnish: true,
    prepActions: ["halve", "measure"],
    cookMethods: ["simmer", "warm"],
    preferredKnife: "paring_knife",
    preferredCookware: "saucepan",
    recommendedStation: "mixing",
  },
  banana: {
    group: "fruit",
    visual: "banana",
    primaryColor: "#e8c84b",
    innerColor: "#f7efcc",
    cookedColor: "#b88f28",
    roughness: 0.56,
    scale: 1.04,
    canCut: true,
    canCook: true,
    canMix: true,
    canPour: false,
    canMeasure: false,
    prepActions: ["slice", "halve", "chop"],
    cookMethods: ["sear", "saute"],
    preferredKnife: "paring_knife",
    preferredCookware: "frying_pan",
    recommendedStation: "cutting",
  },
  "ripe avocado": {
    group: "fruit",
    visual: "avocado",
    primaryColor: "#445c2c",
    innerColor: "#a8cf63",
    cookedColor: "#3a4f25",
    roughness: 0.58,
    scale: 1.04,
    canCut: true,
    canCook: false,
    canMix: true,
    canPour: false,
    canMeasure: false,
    prepActions: ["halve", "slice", "dice", "quarter"],
    cookMethods: [],
    preferredKnife: "chef_knife",
    preferredCookware: null,
    recommendedStation: "cutting",
  },
  "extra-virgin olive oil": {
    group: "liquid",
    visual: "oil_bottle",
    primaryColor: "#b8a027",
    innerColor: "#d9c54c",
    cookedColor: "#a88f1e",
    roughness: 0.16,
    metalness: 0.08,
    scale: 1.0,
    canCut: false,
    canCook: false,
    canMix: true,
    canPour: true,
    canMeasure: true,
    canGarnish: true,
    prepActions: ["measure", "pour"],
    cookMethods: [],
    preferredKnife: null,
    preferredCookware: null,
    recommendedStation: "mixing",
  },
  "herb spice blend": {
    group: "spice",
    visual: "spice_jar",
    primaryColor: "#8f6f3e",
    innerColor: "#a8874e",
    cookedColor: "#6e5128",
    roughness: 0.65,
    scale: 0.96,
    canCut: false,
    canCook: false,
    canMix: true,
    canPour: false,
    canMeasure: true,
    canGarnish: true,
    prepActions: ["measure"],
    cookMethods: [],
    preferredKnife: null,
    preferredCookware: null,
    recommendedStation: "mixing",
  },
};

function darkenHex(hex: string, factor = 0.72): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#6b4f35";
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

/**
 * Resolves any PostgreSQL IngredientDTO (seeded or admin-added) into a full
 * data-driven Virtual Kitchen definition with capabilities and visual metadata.
 */
export function getIngredientDef(ingredient: IngredientDTO): KitchenIngredientDef {
  const norm = ingredient.normalizedName.trim().toLowerCase();
  const exact = EXACT_DEFS[norm];

  // Fallback inference by category / name for custom admin ingredients
  const cat = ingredient.category.toLowerCase();
  const icon = (ingredient.iconKey ?? "").toLowerCase();
  const isCarrot = norm.includes("carrot");
  const isLiquid =
    cat === "liquid" ||
    cat === "sauce" ||
    icon === "liquid" ||
    icon === "oil" ||
    ingredient.defaultUnit === "ml" ||
    ingredient.defaultUnit === "l";
  const isSpice = cat === "spice" || cat === "powder" || icon === "spice";
  const isLeaf = cat === "leafy_green" || icon === "leaf";
  const isGrain = cat === "grain" || cat === "legume" || icon === "grain" || icon === "legume";
  const isProduce = cat === "produce" || cat === "vegetable" || cat === "fruit";

  const baseColor = exact?.primaryColor ?? ingredient.colorHex ?? "#68b888";

  const defaultVisual: VisualArchetype = isCarrot
    ? "carrot"
    : isLiquid
    ? "generic_liquid"
    : isSpice
    ? "spice_jar"
    : isLeaf
    ? "generic_leaf"
    : isGrain
    ? "quinoa"
    : icon === "cube"
    ? "generic_cube"
    : "generic_round";

  const fallbackGroup: IngredientCategoryGroup = isLiquid
    ? cat === "sauce"
      ? "sauce"
      : "liquid"
    : isSpice
    ? "spice"
    : isLeaf
    ? "leafy_green"
    : cat === "grain"
    ? "grain"
    : cat === "legume"
    ? "legume"
    : cat === "fruit"
    ? "fruit"
    : cat === "dairy"
    ? "dairy"
    : cat === "protein"
    ? icon === "fish"
      ? "fish"
      : icon === "egg"
      ? "egg"
      : "meat"
    : "vegetable";

  const fallbackPrep: PrepAction[] = isLiquid
    ? ["measure", "pour"]
    : isSpice || isGrain
    ? ["measure"]
    : isLeaf
    ? ["chop", "trim", "measure"]
    : isProduce
    ? ["chop", "slice", "dice", "halve", "quarter"]
    : ["chop", "slice", "dice"];

  const def: KitchenIngredientDef = {
    key: norm,
    displayName: ingredient.name,
    group: exact?.group ?? fallbackGroup,
    visual: exact?.visual ?? defaultVisual,
    primaryColor: baseColor,
    innerColor: exact?.innerColor ?? "#f2e6d0",
    cookedColor: exact?.cookedColor ?? darkenHex(baseColor, 0.74),
    roughness: exact?.roughness ?? (isLiquid ? 0.2 : 0.62),
    metalness: exact?.metalness ?? 0.04,
    scale: exact?.scale ?? 1.0,
    canCut: exact?.canCut ?? (!isLiquid && !isSpice && !isGrain),
    canCook: exact?.canCook ?? !isSpice,
    canMix: exact?.canMix ?? true,
    canPour: exact?.canPour ?? isLiquid,
    canMeasure: exact?.canMeasure ?? (isLiquid || isSpice || isGrain),
    canGarnish: exact?.canGarnish ?? isSpice,
    prepActions: exact?.prepActions ?? fallbackPrep,
    cookMethods: exact?.cookMethods ?? (isLiquid ? ["warm", "simmer"] : isSpice ? [] : ["saute", "sear"]),
    preferredKnife:
      exact?.preferredKnife !== undefined
        ? exact.preferredKnife
        : isLiquid || isSpice || isGrain
        ? null
        : "chef_knife",
    preferredCookware:
      exact?.preferredCookware !== undefined
        ? exact.preferredCookware
        : isLiquid || isGrain
        ? "saucepan"
        : isSpice
        ? null
        : "frying_pan",
    recommendedStation: exact?.recommendedStation ?? (isLiquid || isSpice || isGrain ? "mixing" : "cutting"),
    stateDescriptions: exact?.stateDescriptions ?? {},
  };

  return def;
}

export function isToolCompatibleWithPrep(
  toolId: KitchenToolId | null,
  action: PrepAction
): boolean {
  if (!toolId) return false;
  const tool = KITCHEN_TOOLS[toolId];
  if (action === "pour") {
    return toolId === "measuring_cup" || toolId === "measuring_spoon" || true;
  }
  return Boolean(tool.supportedPrepActions?.includes(action));
}

export function formatPrepStateLabel(state: PrepState): string {
  if (state === "whole") return "Whole";
  return state.charAt(0).toUpperCase() + state.slice(1);
}

export function formatCookStateLabel(state: CookState): string {
  if (state === "raw") return "Raw";
  if (state === "cooking") return "Cooking";
  if (state === "seared") return "Seared";
  return "Cooked";
}
