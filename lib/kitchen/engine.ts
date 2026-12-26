import {
  COOK_METHOD_META,
  formatPrepStateLabel,
  getIngredientDef,
  KITCHEN_STATIONS,
  KITCHEN_TOOLS,
  PREP_ACTION_META,
  type ContainerId,
  type CookMethod,
  type CookState,
  type GarnishId,
  type KitchenToolId,
  type PrepAction,
  type PrepState,
  type StationId,
} from "@/lib/kitchen/catalog";
import type { IngredientDTO, MeasurementUnit, RecipeDTO } from "@/types/domain";

export interface KitchenItem {
  uid: string;
  ingredient: IngredientDTO;
  quantity: number;
  unit: MeasurementUnit;
  station: StationId;
  slotIndex: number;
  container: ContainerId | null;
  rotationY: number;
  offsetX: number;
  offsetZ: number;
  prepState: PrepState;
  prepHistory: PrepAction[];
  mixState: boolean;
  cookState: CookState;
  cookProgress: number; // 0 to 100
  cookMethod: CookMethod | null;
  plated: boolean;
}

export interface KitchenActivityEntry {
  id: number;
  timeLabel: string;
  message: string;
  tone: "info" | "success" | "warning" | "error";
}

export interface ActiveKitchenAnimation {
  type: "cut" | "mix" | "cook_stir" | "pour" | "measure" | "plate" | "garnish";
  toolId: KitchenToolId;
  targetItemId?: string;
  prepAction?: PrepAction;
  startedAt: number;
  durationMs: number;
}

export interface KitchenFeedback {
  tone: "success" | "warning" | "error" | "info";
  message: string;
  hint?: string;
}

export interface KitchenState {
  items: KitchenItem[];
  selectedItemId: string | null;
  heldItemId: string | null;
  activeTool: KitchenToolId | null;
  activeStation: "overview" | StationId;
  hoveredStation: StationId | null;
  activeRecipe: RecipeDTO | null;
  recipeTitle: string;
  servings: number;
  recipeCategory: "breakfast" | "lunch" | "dinner" | "snack";
  nextUid: number;
  nextLogId: number;
  // Mixing subsystem
  mixBowl: "mixing_bowl" | "prep_bowl";
  mixStirCount: number;
  mixComplete: boolean;
  // Cooking subsystem
  activeCookware: "frying_pan" | "saucepan" | "cooking_pot";
  heatLevel: 0 | 1 | 2 | 3;
  isCooking: boolean;
  cookMethod: CookMethod;
  cookStirCount: number;
  // Plating subsystem
  platingVessel: "serving_plate" | "serving_bowl";
  platingArrangement: "classic" | "composed" | "artistic";
  garnishes: GarnishId[];
  platingFinalized: boolean;
  // Visual feedback
  animation: ActiveKitchenAnimation | null;
  feedback: KitchenFeedback | null;
  activityLog: KitchenActivityEntry[];
}

export type KitchenAction =
  | { type: "ADD_INGREDIENT"; ingredient: IngredientDTO; quantity?: number; unit?: MeasurementUnit; station?: StationId }
  | { type: "REMOVE_ITEM"; uid: string }
  | { type: "SELECT_ITEM"; uid: string | null }
  | { type: "PICK_UP_ITEM"; uid: string | null }
  | { type: "SELECT_TOOL"; toolId: KitchenToolId | null }
  | { type: "SET_STATION"; station: "overview" | StationId }
  | { type: "SET_HOVERED_STATION"; station: StationId | null }
  | { type: "UPDATE_ITEM_QTY"; uid: string; quantity?: number; unit?: MeasurementUnit }
  | { type: "ROTATE_ITEM"; uid: string; deltaRad?: number }
  | { type: "MOVE_ITEM_TO_POSITION"; uid: string; station: StationId; offsetX?: number; offsetZ?: number; container?: ContainerId | null }
  | { type: "DRAG_ITEM_PREVIEW"; uid: string; station: StationId; offsetX: number; offsetZ: number }
  | { type: "TRANSFER_TO_CONTAINER"; uid: string; container: ContainerId }
  | { type: "PERFORM_PREP"; uid: string; action: PrepAction; now: number }
  | { type: "SET_MIX_BOWL"; bowl: "mixing_bowl" | "prep_bowl" }
  | { type: "STIR_MIX"; now: number }
  | { type: "SET_COOKWARE"; cookware: "frying_pan" | "saucepan" | "cooking_pot" }
  | { type: "SET_COOK_METHOD"; method: CookMethod }
  | { type: "SET_HEAT"; level: 0 | 1 | 2 | 3 }
  | { type: "TOGGLE_COOKING" }
  | { type: "COOK_TICK"; deltaSec: number }
  | { type: "STIR_COOK"; now: number }
  | { type: "FINISH_COOKING" }
  | { type: "SET_PLATING_VESSEL"; vessel: "serving_plate" | "serving_bowl" }
  | { type: "SET_ARRANGEMENT"; arrangement: "classic" | "composed" | "artistic" }
  | { type: "TRANSFER_ALL_TO_PLATING"; now: number }
  | { type: "TOGGLE_GARNISH"; garnish: GarnishId; now: number }
  | { type: "FINALIZE_PLATE"; now: number }
  | { type: "CLEAR_ANIMATION" }
  | { type: "CLEAR_FEEDBACK" }
  | { type: "LOAD_RECIPE"; recipe: RecipeDTO }
  | { type: "SET_RECIPE_META"; title?: string; servings?: number; category?: "breakfast" | "lunch" | "dinner" | "snack" }
  | { type: "RESET_KITCHEN" };

function nowLabel(): string {
  try {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch {
    return "now";
  }
}

function appendLog(
  state: KitchenState,
  message: string,
  tone: KitchenActivityEntry["tone"] = "info",
  hint?: string
): Pick<KitchenState, "activityLog" | "nextLogId" | "feedback"> {
  const entry: KitchenActivityEntry = {
    id: state.nextLogId,
    timeLabel: nowLabel(),
    message,
    tone,
  };
  return {
    activityLog: [entry, ...state.activityLog].slice(0, 14),
    nextLogId: state.nextLogId + 1,
    feedback: { tone, message, hint },
  };
}

function defaultQtyForUnit(unit: MeasurementUnit): number {
  if (unit === "piece") return 1;
  if (unit === "tbsp" || unit === "tsp") return 1;
  if (unit === "cup") return 1;
  if (unit === "kg" || unit === "l") return 0.5;
  return 100;
}

function defaultContainerForStation(
  station: StationId,
  state: Pick<KitchenState, "mixBowl" | "activeCookware" | "platingVessel">
): ContainerId | null {
  if (station === "mixing") return state.mixBowl;
  if (station === "cooking") return state.activeCookware;
  if (station === "plating") return state.platingVessel;
  return null;
}

function nextSlotForStation(items: KitchenItem[], station: StationId): number {
  const count = items.filter((i) => i.station === station).length;
  return count % KITCHEN_STATIONS[station].slotPositions.length;
}

export function createInitialKitchenState(): KitchenState {
  return {
    items: [],
    selectedItemId: null,
    heldItemId: null,
    activeTool: "chef_knife",
    activeStation: "overview",
    hoveredStation: null,
    activeRecipe: null,
    recipeTitle: "My NutriCraft Creation",
    servings: 2,
    recipeCategory: "lunch",
    nextUid: 1,
    nextLogId: 1,
    mixBowl: "mixing_bowl",
    mixStirCount: 0,
    mixComplete: false,
    activeCookware: "frying_pan",
    heatLevel: 0,
    isCooking: false,
    cookMethod: "sear",
    cookStirCount: 0,
    platingVessel: "serving_plate",
    platingArrangement: "composed",
    garnishes: [],
    platingFinalized: false,
    animation: null,
    feedback: {
      tone: "info",
      message: "Welcome to the NutriCraft Virtual Kitchen.",
      hint: "Select a recipe or add pantry ingredients, then prep, mix, cook, and plate.",
    },
    activityLog: [],
  };
}

export function getRecipeProgressSummary(state: KitchenState) {
  const recipe = state.activeRecipe;
  if (!recipe) {
    const preppedCount = state.items.filter((i) => i.prepState !== "whole").length;
    const cookedCount = state.items.filter(
      (i) => i.cookState === "cooked" || i.cookState === "seared"
    ).length;
    const platedCount = state.items.filter((i) => i.plated).length;
    return {
      hasRecipe: false,
      totalRequired: state.items.length,
      presentCount: state.items.length,
      missingNames: [] as string[],
      preppedCount,
      cookedCount,
      platedCount,
      checklist: [] as Array<{
        ingredientId: string;
        name: string;
        requiredQty: number;
        unit: MeasurementUnit;
        present: boolean;
        prepped: boolean;
        mixed: boolean;
        cooked: boolean;
        plated: boolean;
      }>,
      completionPercent:
        state.items.length === 0
          ? 0
          : Math.min(
              100,
              Math.round(
                ((preppedCount + cookedCount + platedCount + (state.mixComplete ? 1 : 0)) /
                  Math.max(1, state.items.length * 2 + 1)) *
                  100
              )
            ),
    };
  }

  const checklist = recipe.ingredients.map((ri) => {
    const matches = state.items.filter((item) => item.ingredient.id === ri.ingredientId);
    const present = matches.length > 0;
    const def = getIngredientDef(ri.ingredient);
    const prepped = matches.some((m) => m.prepState !== "whole") || (!def.canCut && !def.canMeasure && !def.canPour);
    const mixed = matches.some((m) => m.mixState);
    const cooked = matches.some((m) => m.cookState === "cooked" || m.cookState === "seared") || !def.canCook;
    const plated = matches.some((m) => m.plated);
    return {
      ingredientId: ri.ingredientId,
      name: ri.ingredientName,
      requiredQty: ri.quantity,
      unit: ri.unit,
      present,
      prepped,
      mixed,
      cooked,
      plated,
    };
  });

  const missingNames = checklist.filter((c) => !c.present).map((c) => c.name);
  const score = checklist.reduce(
    (sum, c) => sum + (c.present ? 1 : 0) + (c.prepped ? 1 : 0) + (c.cooked ? 1 : 0) + (c.plated ? 1 : 0),
    0
  );
  const maxScore = Math.max(1, checklist.length * 4);

  return {
    hasRecipe: true,
    totalRequired: checklist.length,
    presentCount: checklist.filter((c) => c.present).length,
    missingNames,
    preppedCount: checklist.filter((c) => c.prepped).length,
    cookedCount: checklist.filter((c) => c.cooked).length,
    platedCount: checklist.filter((c) => c.plated).length,
    checklist,
    completionPercent: Math.round((score / maxScore) * 100),
  };
}

export function kitchenReducer(state: KitchenState, action: KitchenAction): KitchenState {
  switch (action.type) {
    case "ADD_INGREDIENT": {
      const def = getIngredientDef(action.ingredient);
      const unit = action.unit ?? action.ingredient.defaultUnit;
      const quantity = action.quantity ?? defaultQtyForUnit(unit);
      const station = action.station ?? def.recommendedStation;
      const container = defaultContainerForStation(station, state);
      const uid = `kit-${state.nextUid}`;
      const newItem: KitchenItem = {
        uid,
        ingredient: action.ingredient,
        quantity,
        unit,
        station,
        slotIndex: nextSlotForStation(state.items, station),
        container,
        rotationY: 0,
        offsetX: 0,
        offsetZ: 0,
        prepState: "whole",
        prepHistory: [],
        mixState: false,
        cookState: "raw",
        cookProgress: 0,
        cookMethod: null,
        plated: station === "plating",
      };

      const duplicateCount = state.items.filter(
        (i) => i.ingredient.id === action.ingredient.id
      ).length;

      return {
        ...state,
        items: [...state.items, newItem],
        nextUid: state.nextUid + 1,
        selectedItemId: uid,
        platingFinalized: false,
        ...appendLog(
          state,
          duplicateCount > 0
            ? `Added another portion of ${action.ingredient.name} to ${KITCHEN_STATIONS[station].shortLabel}.`
            : `Placed ${action.ingredient.name} at ${KITCHEN_STATIONS[station].shortLabel}.`,
          duplicateCount > 0 ? "info" : "success",
          def.canCut
            ? "Use a knife at Cutting & Prep to prepare it."
            : def.canPour
            ? "Measure or pour into the Mixing Bowl."
            : "Adjust quantity or move between stations."
        ),
      };
    }

    case "REMOVE_ITEM": {
      const target = state.items.find((i) => i.uid === action.uid);
      if (!target) return state;
      const remaining = state.items.filter((i) => i.uid !== action.uid);
      const panHasItems = remaining.some((i) => i.station === "cooking");
      return {
        ...state,
        items: remaining,
        selectedItemId: state.selectedItemId === action.uid ? null : state.selectedItemId,
        heldItemId: state.heldItemId === action.uid ? null : state.heldItemId,
        isCooking: panHasItems ? state.isCooking : false,
        heatLevel: panHasItems ? state.heatLevel : 0,
        ...appendLog(state, `Removed ${target.ingredient.name} from the kitchen.`, "info"),
      };
    }

    case "SELECT_ITEM": {
      return {
        ...state,
        selectedItemId: action.uid,
      };
    }

    case "PICK_UP_ITEM": {
      if (action.uid === null) {
        return {
          ...state,
          heldItemId: null,
          ...appendLog(state, "Placed object back down.", "info"),
        };
      }
      const target = state.items.find((i) => i.uid === action.uid);
      if (!target) return state;
      return {
        ...state,
        selectedItemId: action.uid,
        heldItemId: action.uid,
        ...appendLog(
          state,
          `Holding ${target.ingredient.name}.`,
          "info",
          "Click any station pad or use the Move buttons to place it."
        ),
      };
    }

    case "SELECT_TOOL": {
      if (!action.toolId) {
        return { ...state, activeTool: null };
      }
      const tool = KITCHEN_TOOLS[action.toolId];
      return {
        ...state,
        activeTool: action.toolId,
        ...(tool.id === "mixing_bowl" || tool.id === "prep_bowl"
          ? { mixBowl: tool.id }
          : {}),
        ...(tool.id === "frying_pan" || tool.id === "saucepan" || tool.id === "cooking_pot"
          ? { activeCookware: tool.id }
          : {}),
        ...(tool.id === "serving_plate" || tool.id === "serving_bowl"
          ? { platingVessel: tool.id }
          : {}),
        ...appendLog(state, `Equipped ${tool.name}.`, "info", tool.usageHint),
      };
    }

    case "SET_STATION": {
      return {
        ...state,
        activeStation: action.station,
      };
    }

    case "SET_HOVERED_STATION": {
      return {
        ...state,
        hoveredStation: action.station,
      };
    }

    case "UPDATE_ITEM_QTY": {
      return {
        ...state,
        items: state.items.map((item) =>
          item.uid === action.uid
            ? {
                ...item,
                ...(action.quantity !== undefined
                  ? { quantity: Math.max(0.1, action.quantity) }
                  : {}),
                ...(action.unit !== undefined ? { unit: action.unit } : {}),
              }
            : item
        ),
      };
    }

    case "ROTATE_ITEM": {
      const delta = action.deltaRad ?? Math.PI / 4;
      const target = state.items.find((i) => i.uid === action.uid);
      if (!target) return state;
      return {
        ...state,
        items: state.items.map((item) =>
          item.uid === action.uid
            ? { ...item, rotationY: item.rotationY + delta }
            : item
        ),
        ...appendLog(state, `Rotated ${target.ingredient.name}.`, "info"),
      };
    }

    case "MOVE_ITEM_TO_POSITION": {
      const target = state.items.find((i) => i.uid === action.uid);
      if (!target) return state;
      const def = getIngredientDef(target.ingredient);

      // Edge-case guard: Warn if placing raw liquid directly onto bare cutting board
      if (action.station === "cutting" && def.canPour && !def.canCut && action.container !== "prep_bowl") {
        return {
          ...state,
          heldItemId: null,
          ...appendLog(
            state,
            `Cannot place liquid ${target.ingredient.name} directly on the cutting board.`,
            "warning",
            "Transfer liquids to the Mixing Bowl, Prep Bowl, or Saucepan instead."
          ),
        };
      }

      // Edge-case guard: Prevent placing non-cookable items (e.g. avocado/cucumber/olive oil alone) as active heat warning
      const container =
        action.container !== undefined
          ? action.container
          : defaultContainerForStation(action.station, state);

      const clampedX = Math.max(-0.42, Math.min(0.42, action.offsetX ?? 0));
      const clampedZ = Math.max(-0.32, Math.min(0.32, action.offsetZ ?? 0));

      const isPlated = action.station === "plating";

      return {
        ...state,
        heldItemId: null,
        selectedItemId: action.uid,
        items: state.items.map((item) =>
          item.uid === action.uid
            ? {
                ...item,
                station: action.station,
                container,
                slotIndex: nextSlotForStation(
                  state.items.filter((x) => x.uid !== action.uid),
                  action.station
                ),
                offsetX: clampedX,
                offsetZ: clampedZ,
                plated: isPlated,
              }
            : item
        ),
        ...(isPlated ? { platingFinalized: false } : {}),
        ...appendLog(
          state,
          `Moved ${target.ingredient.name} to ${KITCHEN_STATIONS[action.station].label}${
            container ? ` (${KITCHEN_TOOLS[container].shortName})` : ""
          }.`,
          action.station === "cooking" && !def.canCook ? "warning" : "success",
          action.station === "cooking" && !def.canCook
            ? `${target.ingredient.name} is best used raw or as a finishing drizzle.`
            : undefined
        ),
      };
    }

    case "DRAG_ITEM_PREVIEW": {
      const clampedX = Math.max(-0.55, Math.min(0.55, action.offsetX));
      const clampedZ = Math.max(-0.45, Math.min(0.45, action.offsetZ));
      return {
        ...state,
        items: state.items.map((item) =>
          item.uid === action.uid
            ? {
                ...item,
                station: action.station,
                offsetX: clampedX,
                offsetZ: clampedZ,
                plated: action.station === "plating",
              }
            : item
        ),
      };
    }

    case "TRANSFER_TO_CONTAINER": {
      const target = state.items.find((i) => i.uid === action.uid);
      if (!target) return state;
      const tool = KITCHEN_TOOLS[action.container];
      return {
        ...state,
        heldItemId: null,
        selectedItemId: action.uid,
        items: state.items.map((item) =>
          item.uid === action.uid
            ? {
                ...item,
                station: tool.station,
                container: action.container,
                slotIndex: nextSlotForStation(
                  state.items.filter((x) => x.uid !== action.uid),
                  tool.station
                ),
                offsetX: 0,
                offsetZ: 0,
                plated: tool.station === "plating",
              }
            : item
        ),
        ...(action.container === "mixing_bowl" || action.container === "prep_bowl"
          ? { mixBowl: action.container, mixComplete: false }
          : {}),
        ...(action.container === "frying_pan" ||
        action.container === "saucepan" ||
        action.container === "cooking_pot"
          ? { activeCookware: action.container }
          : {}),
        ...(action.container === "serving_plate" || action.container === "serving_bowl"
          ? { platingVessel: action.container, platingFinalized: false }
          : {}),
        ...appendLog(
          state,
          `Transferred ${target.ingredient.name} into ${tool.name}.`,
          "success"
        ),
      };
    }

    case "PERFORM_PREP": {
      const target = state.items.find((i) => i.uid === action.uid);
      if (!target) {
        return {
          ...state,
          ...appendLog(state, "Select an ingredient first before performing prep.", "warning"),
        };
      }
      const def = getIngredientDef(target.ingredient);
      const meta = PREP_ACTION_META[action.action];

      // Capability check
      if (!def.prepActions.includes(action.action)) {
        return {
          ...state,
          ...appendLog(
            state,
            `${target.ingredient.name} does not support "${meta.label}".`,
            "warning",
            def.prepActions.length > 0
              ? `Try: ${def.prepActions.map((a) => PREP_ACTION_META[a].label).join(", ")}.`
              : "This ingredient cannot be prepped further here."
          ),
        };
      }

      // Duplicate action check
      if (target.prepState === meta.resultingState) {
        return {
          ...state,
          ...appendLog(
            state,
            `${target.ingredient.name} is already ${formatPrepStateLabel(target.prepState).toLowerCase()}.`,
            "info",
            "Transfer it to Mixing, Cooking, or Plating."
          ),
        };
      }

      // Check station & tool rules gracefully (allow auto-highlighting mismatch as warning)
      if (meta.requiresKnife) {
        const equippedTool = state.activeTool ? KITCHEN_TOOLS[state.activeTool] : null;
        if (!equippedTool || equippedTool.kind !== "knife") {
          const suggested = def.preferredKnife ? KITCHEN_TOOLS[def.preferredKnife].name : "Chef's Knife";
          return {
            ...state,
            ...appendLog(
              state,
              `Equip a knife before trying to ${meta.label.toLowerCase()} ${target.ingredient.name}.`,
              "warning",
              `Select ${suggested} from the Tool Rack.`
            ),
          };
        }
        if (!equippedTool.supportedPrepActions?.includes(action.action)) {
          return {
            ...state,
            ...appendLog(
              state,
              `${equippedTool.name} isn't ideal for "${meta.label}".`,
              "warning",
              `Switch to ${action.action === "trim" ? "Paring Knife" : "Chef's Knife"}.`
            ),
          };
        }
      }

      if (meta.requiresMeasureTool) {
        const equippedTool = state.activeTool ? KITCHEN_TOOLS[state.activeTool] : null;
        if (!equippedTool || equippedTool.kind !== "measuring") {
          return {
            ...state,
            ...appendLog(
              state,
              `Equip a Measuring Cup or Measuring Spoons to measure ${target.ingredient.name}.`,
              "warning",
              "Pick Measuring Cup or Spoons from the Tool Rack."
            ),
          };
        }
      }

      const activeToolId: KitchenToolId =
        state.activeTool ??
        (meta.requiresKnife
          ? (def.preferredKnife ?? "chef_knife")
          : meta.requiresMeasureTool
          ? "measuring_cup"
          : "wooden_spoon");

      return {
        ...state,
        activeStation: meta.requiresKnife ? "cutting" : state.activeStation,
        items: state.items.map((item) =>
          item.uid === action.uid
            ? {
                ...item,
                station: meta.requiresKnife ? "cutting" : item.station,
                container: meta.requiresKnife ? null : item.container,
                prepState: meta.resultingState,
                prepHistory: [...item.prepHistory, action.action],
              }
            : item
        ),
        animation: {
          type: meta.requiresKnife
            ? "cut"
            : action.action === "pour"
            ? "pour"
            : "measure",
          toolId: activeToolId,
          targetItemId: action.uid,
          prepAction: action.action,
          startedAt: action.now,
          durationMs: 950,
        },
        ...appendLog(
          state,
          `${meta.label}d ${target.ingredient.name} → ${formatPrepStateLabel(meta.resultingState)}.`,
          "success",
          def.canCook
            ? "Ready to transfer to Mixing Bowl or Cooking Range."
            : "Ready to mix or plate!"
        ),
      };
    }

    case "SET_MIX_BOWL": {
      return {
        ...state,
        mixBowl: action.bowl,
        ...appendLog(state, `Active bowl set to ${KITCHEN_TOOLS[action.bowl].name}.`, "info"),
      };
    }

    case "STIR_MIX": {
      const bowlItems = state.items.filter((i) => i.station === "mixing");
      if (bowlItems.length === 0) {
        return {
          ...state,
          ...appendLog(
            state,
            "Your Mixing Bowl is empty.",
            "warning",
            "Move or add ingredients to the Mixing Station first."
          ),
        };
      }
      if (bowlItems.length === 1) {
        return {
          ...state,
          ...appendLog(
            state,
            "Add at least 2 ingredients to combine them in the bowl.",
            "warning",
            "Single ingredient can still be prepped or moved to cooking."
          ),
        };
      }

      const equipped = state.activeTool ? KITCHEN_TOOLS[state.activeTool] : null;
      if (!equipped?.supportsMixing) {
        return {
          ...state,
          ...appendLog(
            state,
            "Equip Whisk, Wooden Spoon, or Spatula to mix.",
            "warning",
            "Select a mixing utensil from the Tool Rack."
          ),
        };
      }

      const nextStir = state.mixStirCount + 1;
      const done = nextStir >= 2;
      return {
        ...state,
        activeStation: "mixing",
        mixStirCount: nextStir,
        mixComplete: done,
        items: state.items.map((item) =>
          item.station === "mixing" ? { ...item, mixState: done || nextStir >= 1 } : item
        ),
        animation: {
          type: "mix",
          toolId: equipped.id,
          startedAt: action.now,
          durationMs: 1100,
        },
        ...appendLog(
          state,
          done
            ? `Combined ${bowlItems.length} ingredients smoothly with ${equipped.name}!`
            : `Stirred mixture (${nextStir}/2) with ${equipped.name}.`,
          done ? "success" : "info",
          done ? "Transfer mixture to Cooking Range or Plating Station." : "Stir once more to fully combine."
        ),
      };
    }

    case "SET_COOKWARE": {
      return {
        ...state,
        activeCookware: action.cookware,
        items: state.items.map((i) =>
          i.station === "cooking" ? { ...i, container: action.cookware } : i
        ),
        ...appendLog(state, `Switched cookware to ${KITCHEN_TOOLS[action.cookware].name}.`, "info"),
      };
    }

    case "SET_COOK_METHOD": {
      return {
        ...state,
        cookMethod: action.method,
        ...appendLog(state, `Cooking method set to ${COOK_METHOD_META[action.method].label}.`, "info"),
      };
    }

    case "SET_HEAT": {
      const hasPanItems = state.items.some((i) => i.station === "cooking");
      if (action.level > 0 && !hasPanItems) {
        return {
          ...state,
          heatLevel: action.level,
          ...appendLog(
            state,
            `Burner heat set to ${action.level}/3 — pan is empty.`,
            "info",
            "Transfer cookable ingredients to the Cooking Range before starting."
          ),
        };
      }
      return {
        ...state,
        heatLevel: action.level,
        ...(action.level === 0 ? { isCooking: false } : {}),
      };
    }

    case "TOGGLE_COOKING": {
      const cookingItems = state.items.filter((i) => i.station === "cooking");
      if (!state.isCooking && cookingItems.length === 0) {
        return {
          ...state,
          ...appendLog(
            state,
            `Place ingredients in ${KITCHEN_TOOLS[state.activeCookware].name} before starting the stove.`,
            "warning",
            "Select an ingredient and click 'Move to Cooking'."
          ),
        };
      }
      const nextIsCooking = !state.isCooking;
      const methodMeta = COOK_METHOD_META[state.cookMethod];
      return {
        ...state,
        activeStation: "cooking",
        isCooking: nextIsCooking,
        heatLevel: nextIsCooking
          ? state.heatLevel > 0
            ? state.heatLevel
            : methodMeta.recommendedHeat
          : state.heatLevel,
        items: state.items.map((item) =>
          item.station === "cooking" && nextIsCooking && item.cookProgress < 100
            ? { ...item, cookState: "cooking", cookMethod: state.cookMethod }
            : item
        ),
        ...appendLog(
          state,
          nextIsCooking
            ? `Started ${methodMeta.label.toLowerCase()} in ${KITCHEN_TOOLS[state.activeCookware].name} (${cookingItems.length} item${cookingItems.length === 1 ? "" : "s"}).`
            : "Paused induction stove.",
          nextIsCooking ? "success" : "info"
        ),
      };
    }

    case "COOK_TICK": {
      if (!state.isCooking || state.heatLevel === 0) return state;
      const cookingItems = state.items.filter((i) => i.station === "cooking");
      if (cookingItems.length === 0) {
        return { ...state, isCooking: false };
      }
      const rate = 14 + state.heatLevel * 8; // % per second
      const targetState = COOK_METHOD_META[state.cookMethod].targetState;
      let anyStillCooking = false;
      const nextItems = state.items.map((item) => {
        if (item.station !== "cooking" || item.cookProgress >= 100) return item;
        const nextProgress = Math.min(100, item.cookProgress + action.deltaSec * rate);
        if (nextProgress < 100) {
          anyStillCooking = true;
          return { ...item, cookProgress: nextProgress, cookState: "cooking" as const };
        }
        return {
          ...item,
          cookProgress: 100,
          cookState: targetState,
          cookMethod: state.cookMethod,
        };
      });

      if (!anyStillCooking) {
        return {
          ...state,
          items: nextItems,
          isCooking: false,
          heatLevel: 0,
          ...appendLog(
            state,
            `Cooking complete! ${cookingItems.length} item${cookingItems.length === 1 ? "" : "s"} ${targetState}.`,
            "success",
            "Transfer finished items to the Plating Station."
          ),
        };
      }

      return { ...state, items: nextItems };
    }

    case "STIR_COOK": {
      const cookingItems = state.items.filter((i) => i.station === "cooking");
      if (cookingItems.length === 0) {
        return {
          ...state,
          ...appendLog(state, "Nothing in the cookware to stir or turn.", "warning"),
        };
      }
      const equipped = state.activeTool ? KITCHEN_TOOLS[state.activeTool] : null;
      if (!equipped?.supportsCooking) {
        return {
          ...state,
          ...appendLog(
            state,
            "Equip Spatula, Tongs, Wooden Spoon, or Ladle to turn food.",
            "warning"
          ),
        };
      }
      return {
        ...state,
        cookStirCount: state.cookStirCount + 1,
        items: state.items.map((item) =>
          item.station === "cooking" && item.cookProgress < 100
            ? {
                ...item,
                cookProgress: Math.min(100, item.cookProgress + 18),
                cookState: item.cookProgress + 18 >= 100 ? COOK_METHOD_META[state.cookMethod].targetState : "cooking",
              }
            : item
        ),
        animation: {
          type: "cook_stir",
          toolId: equipped.id,
          startedAt: action.now,
          durationMs: 900,
        },
        ...appendLog(state, `Turned & stirred with ${equipped.name} (+18% cook progress).`, "success"),
      };
    }

    case "FINISH_COOKING": {
      const targetState = COOK_METHOD_META[state.cookMethod].targetState;
      const cookingItems = state.items.filter((i) => i.station === "cooking");
      if (cookingItems.length === 0) return state;
      return {
        ...state,
        isCooking: false,
        heatLevel: 0,
        items: state.items.map((item) =>
          item.station === "cooking"
            ? { ...item, cookProgress: 100, cookState: targetState, cookMethod: state.cookMethod }
            : item
        ),
        ...appendLog(
          state,
          `Marked ${cookingItems.length} item${cookingItems.length === 1 ? "" : "s"} as ${targetState}.`,
          "success",
          "Ready to plate!"
        ),
      };
    }

    case "SET_PLATING_VESSEL": {
      return {
        ...state,
        platingVessel: action.vessel,
        items: state.items.map((item) =>
          item.station === "plating" ? { ...item, container: action.vessel } : item
        ),
        ...appendLog(state, `Switched plating vessel to ${KITCHEN_TOOLS[action.vessel].name}.`, "info"),
      };
    }

    case "SET_ARRANGEMENT": {
      return {
        ...state,
        platingArrangement: action.arrangement,
        ...appendLog(state, `Plating style set to ${action.arrangement}.`, "info"),
      };
    }

    case "TRANSFER_ALL_TO_PLATING": {
      if (state.items.length === 0) {
        return {
          ...state,
          ...appendLog(state, "No ingredients on the counter to plate yet.", "warning"),
        };
      }
      return {
        ...state,
        activeStation: "plating",
        isCooking: false,
        heatLevel: 0,
        platingFinalized: false,
        items: state.items.map((item, idx) => ({
          ...item,
          station: "plating",
          container: state.platingVessel,
          slotIndex: idx % KITCHEN_STATIONS.plating.slotPositions.length,
          plated: true,
        })),
        animation: {
          type: "plate",
          toolId: "tongs",
          startedAt: action.now,
          durationMs: 900,
        },
        ...appendLog(
          state,
          `Plated ${state.items.length} components onto ${KITCHEN_TOOLS[state.platingVessel].name}.`,
          "success",
          "Add garnish accents and finalize your presentation!"
        ),
      };
    }

    case "TOGGLE_GARNISH": {
      const exists = state.garnishes.includes(action.garnish);
      const nextGarnishes = exists
        ? state.garnishes.filter((g) => g !== action.garnish)
        : [...state.garnishes, action.garnish];
      return {
        ...state,
        activeStation: "plating",
        garnishes: nextGarnishes,
        animation: {
          type: "garnish",
          toolId: "garnish_tweezers",
          startedAt: action.now,
          durationMs: 750,
        },
        ...appendLog(
          state,
          exists ? `Removed ${action.garnish.replace("_", " ")} garnish.` : `Added ${action.garnish.replace("_", " ")} garnish with Plating Tweezers.`,
          "success"
        ),
      };
    }

    case "FINALIZE_PLATE": {
      const platedCount = state.items.filter((i) => i.station === "plating" || i.plated).length;
      if (platedCount === 0) {
        return {
          ...state,
          ...appendLog(
            state,
            "Transfer at least one ingredient to the Plating Station first.",
            "warning"
          ),
        };
      }
      return {
        ...state,
        activeStation: "plating",
        platingFinalized: true,
        animation: {
          type: "plate",
          toolId: "garnish_tweezers",
          startedAt: action.now,
          durationMs: 850,
        },
        ...appendLog(
          state,
          `"${state.recipeTitle}" presentation finalized with ${state.garnishes.length} garnish accent${state.garnishes.length === 1 ? "" : "s"}!`,
          "success",
          "Save to PostgreSQL or place a prototype order."
        ),
      };
    }

    case "CLEAR_ANIMATION": {
      return { ...state, animation: null };
    }

    case "CLEAR_FEEDBACK": {
      return { ...state, feedback: null };
    }

    case "LOAD_RECIPE": {
      const recipe = action.recipe;
      let uidCounter = state.nextUid;
      const loadedItems: KitchenItem[] = recipe.ingredients.map((ri, idx) => {
        const def = getIngredientDef(ri.ingredient);
        const station: StationId =
          idx < 2 && def.canCut
            ? "cutting"
            : def.canCook && idx >= 2 && idx < 4
            ? "cooking"
            : def.recommendedStation;
        return {
          uid: `kit-${uidCounter++}`,
          ingredient: ri.ingredient,
          quantity: ri.quantity,
          unit: ri.unit,
          station,
          slotIndex: idx % KITCHEN_STATIONS[station].slotPositions.length,
          container: defaultContainerForStation(station, state),
          rotationY: 0,
          offsetX: 0,
          offsetZ: 0,
          prepState: "whole",
          prepHistory: [],
          mixState: false,
          cookState: "raw",
          cookProgress: 0,
          cookMethod: null,
          plated: false,
        };
      });

      return {
        ...createInitialKitchenState(),
        items: loadedItems,
        nextUid: uidCounter,
        selectedItemId: loadedItems[0]?.uid ?? null,
        activeRecipe: recipe,
        recipeTitle: recipe.title,
        servings: recipe.servings,
        recipeCategory:
          recipe.category === "breakfast" ||
          recipe.category === "lunch" ||
          recipe.category === "dinner" ||
          recipe.category === "snack"
            ? recipe.category
            : "lunch",
        activeStation: "overview",
        activityLog: [
          {
            id: 1,
            timeLabel: nowLabel(),
            message: `Loaded recipe "${recipe.title}" (${loadedItems.length} ingredients).`,
            tone: "success",
          },
        ],
        nextLogId: 2,
        feedback: {
          tone: "success",
          message: `Loaded "${recipe.title}" from PostgreSQL.`,
          hint: "Follow the checklist: prep on Cutting Board, combine in Mixing Bowl, cook on Range, then plate.",
        },
      };
    }

    case "SET_RECIPE_META": {
      return {
        ...state,
        ...(action.title !== undefined ? { recipeTitle: action.title } : {}),
        ...(action.servings !== undefined
          ? { servings: Math.max(1, Math.min(20, action.servings)) }
          : {}),
        ...(action.category !== undefined ? { recipeCategory: action.category } : {}),
      };
    }

    case "RESET_KITCHEN": {
      return {
        ...createInitialKitchenState(),
        nextUid: state.nextUid,
        nextLogId: state.nextLogId + 1,
        activityLog: [
          {
            id: state.nextLogId,
            timeLabel: nowLabel(),
            message: "Kitchen reset to a clean countertop.",
            tone: "info",
          },
        ],
      };
    }

    default:
      return state;
  }
}
