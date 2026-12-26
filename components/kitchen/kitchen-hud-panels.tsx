"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  COOK_METHOD_META,
  formatCookStateLabel,
  formatPrepStateLabel,
  GARNISH_OPTIONS,
  getIngredientDef,
  KITCHEN_STATION_ORDER,
  KITCHEN_STATIONS,
  KITCHEN_TOOL_LIST,
  KITCHEN_TOOLS,
  PREP_ACTION_META,
  type CameraViewId,
  type ContainerId,
  type CookMethod,
  type GarnishId,
  type KitchenToolId,
  type PrepAction,
  type StationId,
} from "@/lib/kitchen/catalog";
import type { KitchenAction, KitchenItem, KitchenState } from "@/lib/kitchen/engine";
import type { MeasurementUnit } from "@/types/domain";

const UNITS: readonly MeasurementUnit[] = ["g", "kg", "ml", "l", "cup", "tbsp", "tsp", "piece", "oz"];
const ALL_PREP_ACTIONS: readonly PrepAction[] = [
  "chop",
  "slice",
  "dice",
  "halve",
  "quarter",
  "trim",
  "mince",
  "measure",
  "pour",
];

export function StationNavBar({
  state,
  onSelectStation,
}: {
  state: KitchenState;
  onSelectStation: (station: CameraViewId) => void;
}) {
  const countAt = (id: StationId) => state.items.filter((i) => i.station === id).length;

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Kitchen stations">
      <button
        type="button"
        role="tab"
        aria-selected={state.activeStation === "overview"}
        onClick={() => onSelectStation("overview")}
        className={cn(
          "rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
          state.activeStation === "overview"
            ? "border-foreground bg-foreground text-background shadow-xs"
            : "border-border bg-surface text-muted-foreground hover:text-foreground"
        )}
      >
        Overview
      </button>

      {KITCHEN_STATION_ORDER.map((stationId, idx) => {
        const s = KITCHEN_STATIONS[stationId];
        const active = state.activeStation === stationId;
        const count = countAt(stationId);
        return (
          <button
            key={stationId}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectStation(stationId)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
              active
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
            )}
          >
            <span className="opacity-65 text-[10px]">{idx + 1}</span>
            <span>{s.shortLabel}</span>
            {count > 0 ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums",
                  active ? "bg-white/25 text-white" : "bg-surface-muted text-foreground"
                )}
              >
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function ToolRackBar({
  activeTool,
  selectedItem,
  onSelectTool,
}: {
  activeTool: KitchenToolId | null;
  selectedItem: KitchenItem | null;
  onSelectTool: (id: KitchenToolId) => void;
}) {
  const def = selectedItem ? getIngredientDef(selectedItem.ingredient) : null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-3 shadow-[var(--shadow-soft)]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Tool Rack ({KITCHEN_TOOL_LIST.length})
          </span>
          {activeTool ? (
            <Badge variant="primary" className="py-0 text-[10px]">
              Equipped: {KITCHEN_TOOLS[activeTool].name}
            </Badge>
          ) : null}
        </div>
        {def ? (
          <span className="text-[11px] text-muted-foreground">
            {def.preferredKnife
              ? `Best prep: ${KITCHEN_TOOLS[def.preferredKnife].shortName}`
              : def.canPour
              ? "Best prep: Measure Cup / Spoon"
              : "Best prep: Mixing Bowl / Cookware"}
          </span>
        ) : (
          <span className="text-[11px] text-muted-foreground">
            Select a utensil to equip it
          </span>
        )}
      </div>

      <div className="nc-no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {KITCHEN_TOOL_LIST.map((tool) => {
          const isActive = activeTool === tool.id;
          const isRecommended =
            def &&
            (def.preferredKnife === tool.id ||
              def.preferredCookware === tool.id ||
              (def.canMeasure && tool.kind === "measuring") ||
              (def.canMix && tool.id === "whisk"));
          return (
            <button
              key={tool.id}
              type="button"
              title={tool.description}
              onClick={() => onSelectTool(tool.id)}
              className={cn(
                "shrink-0 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer",
                isActive
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : isRecommended
                  ? "border-secondary/45 bg-secondary-soft text-secondary hover:border-secondary"
                  : "border-border bg-surface-muted/45 text-foreground hover:border-border-strong hover:bg-surface-muted"
              )}
            >
              {tool.shortName}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SelectedIngredientPanel({
  item,
  state,
  dispatch,
}: {
  item: KitchenItem;
  state: KitchenState;
  dispatch: (action: KitchenAction) => void;
}) {
  const def = getIngredientDef(item.ingredient);
  const isHeld = state.heldItemId === item.uid;
  const activeTool = state.activeTool ? KITCHEN_TOOLS[state.activeTool] : null;

  return (
    <div className="space-y-3 rounded-2xl border border-primary/35 bg-primary-soft/20 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
              style={{ backgroundColor: def.primaryColor }}
            />
            <p className="truncate text-sm font-semibold text-foreground">
              {item.ingredient.name}
            </p>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge variant="outline" className="px-2 py-0 text-[10px]">
              {KITCHEN_STATIONS[item.station].shortLabel}
            </Badge>
            <Badge
              variant={item.prepState !== "whole" ? "secondary" : "muted"}
              className="px-2 py-0 text-[10px]"
            >
              {formatPrepStateLabel(item.prepState)}
            </Badge>
            <Badge
              variant={
                item.cookState === "cooked" || item.cookState === "seared"
                  ? "warm"
                  : item.cookState === "cooking"
                  ? "primary"
                  : "muted"
              }
              className="px-2 py-0 text-[10px]"
            >
              {formatCookStateLabel(item.cookState)}
              {item.cookState === "cooking" ? ` ${Math.round(item.cookProgress)}%` : ""}
            </Badge>
            {item.mixState ? (
              <Badge variant="secondary" className="px-2 py-0 text-[10px]">
                Mixed
              </Badge>
            ) : null}
            {item.plated ? (
              <Badge variant="primary" className="px-2 py-0 text-[10px]">
                Plated
              </Badge>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          aria-label={`Remove ${item.ingredient.name}`}
          onClick={() => dispatch({ type: "REMOVE_ITEM", uid: item.uid })}
          className="rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-primary-soft hover:text-primary cursor-pointer"
        >
          Remove
        </button>
      </div>

      {/* Quantity & Unit */}
      <div className="flex items-center gap-2">
        <input
          type="number"
          step="any"
          min="0.1"
          aria-label="Ingredient quantity"
          value={item.quantity}
          onChange={(e) =>
            dispatch({
              type: "UPDATE_ITEM_QTY",
              uid: item.uid,
              quantity: Math.max(0.1, Number(e.target.value) || 0.1),
            })
          }
          className="h-8 w-20 rounded-lg border border-border bg-surface px-2 text-xs text-foreground tabular-nums"
        />
        <select
          aria-label="Ingredient unit"
          value={item.unit}
          onChange={(e) =>
            dispatch({
              type: "UPDATE_ITEM_QTY",
              uid: item.uid,
              unit: e.target.value as MeasurementUnit,
            })
          }
          className="h-8 flex-1 rounded-lg border border-border bg-surface px-2 text-xs text-foreground"
        >
          {UNITS.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </div>

      {/* Manipulation: Pick up / Rotate / Move stations */}
      <div className="space-y-1.5">
        <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
          Manipulate &amp; Transfer
        </p>
        <div className="flex flex-wrap gap-1.5">
          <Button
            variant={isHeld ? "primary" : "outline"}
            size="sm"
            className="h-7 px-2.5 text-[11px]"
            onClick={() => dispatch({ type: "PICK_UP_ITEM", uid: isHeld ? null : item.uid })}
          >
            {isHeld ? "Drop Object" : "Pick Up"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-[11px]"
            onClick={() => dispatch({ type: "ROTATE_ITEM", uid: item.uid })}
          >
            Rotate 45°
          </Button>
        </div>

        <div className="flex flex-wrap gap-1">
          {KITCHEN_STATION_ORDER.filter((s) => s !== "pantry").map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => dispatch({ type: "MOVE_ITEM_TO_POSITION", uid: item.uid, station: st })}
              className={cn(
                "rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer",
                item.station === st
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-foreground hover:border-primary/40"
              )}
            >
              → {KITCHEN_STATIONS[st].shortLabel}
            </button>
          ))}
        </div>

        {/* Direct Container transfer */}
        <div className="flex flex-wrap gap-1 pt-0.5">
          {(["prep_bowl", "mixing_bowl", "frying_pan", "saucepan", "cooking_pot", "serving_plate", "serving_bowl"] as ContainerId[]).map(
            (cid) => (
              <button
                key={cid}
                type="button"
                onClick={() => dispatch({ type: "TRANSFER_TO_CONTAINER", uid: item.uid, container: cid })}
                className={cn(
                  "rounded-md border px-1.5 py-0.5 text-[10px] transition-colors cursor-pointer",
                  item.container === cid
                    ? "border-secondary bg-secondary-soft text-secondary font-semibold"
                    : "border-border bg-surface-muted/40 text-muted-foreground hover:text-foreground"
                )}
              >
                {KITCHEN_TOOLS[cid].shortName}
              </button>
            )
          )}
        </div>
      </div>

      {/* Capability-driven Preparation Actions */}
      <div className="space-y-1.5 border-t border-border/70 pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            Preparation Actions
          </p>
          {activeTool ? (
            <span className="text-[10px] text-muted-foreground">
              Tool: {activeTool.shortName}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1">
          {ALL_PREP_ACTIONS.map((action) => {
            const supported = def.prepActions.includes(action);
            const meta = PREP_ACTION_META[action];
            const isDone = item.prepState === meta.resultingState;
            return (
              <button
                key={action}
                type="button"
                onClick={() =>
                  dispatch({
                    type: "PERFORM_PREP",
                    uid: item.uid,
                    action,
                    now: Date.now(),
                  })
                }
                className={cn(
                  "rounded-lg border px-2 py-1 text-[11px] font-medium transition-all cursor-pointer",
                  isDone
                    ? "border-secondary bg-secondary-soft text-secondary"
                    : supported
                    ? "border-border bg-surface text-foreground hover:border-primary hover:bg-primary-soft/50"
                    : "border-dashed border-border/70 bg-transparent text-muted-foreground/55 hover:border-accent-warm/60"
                )}
                title={
                  supported
                    ? `${meta.label} ${item.ingredient.name}`
                    : `${item.ingredient.name} does not normally support ${meta.label.toLowerCase()} (click to see why)`
                }
              >
                {isDone ? `✓ ${meta.label}` : meta.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function StationWorkflowPanel({
  state,
  dispatch,
}: {
  state: KitchenState;
  dispatch: (action: KitchenAction) => void;
}) {
  const mixItems = state.items.filter((i) => i.station === "mixing");
  const cookItems = state.items.filter((i) => i.station === "cooking");
  const platedItems = state.items.filter((i) => i.station === "plating" || i.plated);

  const avgCookProgress =
    cookItems.length === 0
      ? 0
      : Math.round(
          cookItems.reduce((sum, i) => sum + i.cookProgress, 0) / cookItems.length
        );

  return (
    <div className="space-y-3">
      {/* Mixing Controls */}
      <div className="rounded-2xl border border-border bg-surface-muted/40 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-foreground">Mixing Station</p>
          <Badge variant={state.mixComplete ? "secondary" : "outline"} className="text-[10px]">
            {mixItems.length} in bowl{state.mixComplete ? " · Combined" : ""}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["mixing_bowl", "prep_bowl"] as const).map((bowl) => (
            <button
              key={bowl}
              type="button"
              onClick={() => dispatch({ type: "SET_MIX_BOWL", bowl })}
              className={cn(
                "rounded-lg border px-2 py-1 text-[10px] font-medium cursor-pointer",
                state.mixBowl === bowl
                  ? "border-secondary bg-secondary text-secondary-foreground"
                  : "border-border bg-surface text-muted-foreground"
              )}
            >
              {KITCHEN_TOOLS[bowl].shortName}
            </button>
          ))}
          <Button
            variant="secondary"
            size="sm"
            className="h-7 px-3 text-[11px] ml-auto"
            onClick={() => dispatch({ type: "STIR_MIX", now: Date.now() })}
          >
            Stir / Mix ({state.mixStirCount}/2)
          </Button>
        </div>
      </div>

      {/* Cooking Controls */}
      <div className="rounded-2xl border border-border bg-surface-muted/40 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-foreground">Cooking Range</p>
          <Badge variant={state.isCooking ? "primary" : avgCookProgress === 100 ? "secondary" : "outline"} className="text-[10px]">
            {state.isCooking
              ? `Active ${avgCookProgress}%`
              : avgCookProgress === 100 && cookItems.length > 0
              ? "Cooked"
              : `${cookItems.length} in pan`}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-1">
          {(["frying_pan", "saucepan", "cooking_pot"] as const).map((cw) => (
            <button
              key={cw}
              type="button"
              onClick={() => dispatch({ type: "SET_COOKWARE", cookware: cw })}
              className={cn(
                "rounded-lg border px-2 py-1 text-[10px] font-medium cursor-pointer",
                state.activeCookware === cw
                  ? "border-accent-warm bg-accent-warm-soft text-foreground font-semibold"
                  : "border-border bg-surface text-muted-foreground"
              )}
            >
              {KITCHEN_TOOLS[cw].shortName}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Cooking method"
            value={state.cookMethod}
            onChange={(e) => dispatch({ type: "SET_COOK_METHOD", method: e.target.value as CookMethod })}
            className="h-7 rounded-lg border border-border bg-surface px-2 text-[11px] text-foreground"
          >
            {(Object.keys(COOK_METHOD_META) as CookMethod[]).map((m) => (
              <option key={m} value={m}>
                {COOK_METHOD_META[m].label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5">
            {([0, 1, 2, 3] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => dispatch({ type: "SET_HEAT", level: lvl })}
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer",
                  state.heatLevel === lvl
                    ? lvl === 0
                      ? "bg-surface-muted text-foreground"
                      : "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {lvl === 0 ? "Off" : `H${lvl}`}
              </button>
            ))}
          </div>
        </div>

        {/* Live Cooking Progress Bar */}
        {cookItems.length > 0 ? (
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${avgCookProgress}%` }}
            />
          </div>
        ) : null}

        <div className="flex flex-wrap gap-1.5">
          <Button
            variant={state.isCooking ? "outline" : "primary"}
            size="sm"
            className="h-7 px-2.5 text-[11px]"
            onClick={() => dispatch({ type: "TOGGLE_COOKING" })}
          >
            {state.isCooking ? "Pause Heat" : "Start Cooking"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-[11px]"
            onClick={() => dispatch({ type: "STIR_COOK", now: Date.now() })}
          >
            Stir / Turn
          </Button>
          {cookItems.length > 0 && avgCookProgress < 100 ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-[11px]"
              onClick={() => dispatch({ type: "FINISH_COOKING" })}
            >
              Finish
            </Button>
          ) : null}
        </div>
      </div>

      {/* Plating & Garnish Controls */}
      <div className="rounded-2xl border border-border bg-surface-muted/40 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-foreground">Plating &amp; Garnish</p>
          <Badge variant={state.platingFinalized ? "secondary" : "outline"} className="text-[10px]">
            {state.platingFinalized ? "Plated & Ready" : `${platedItems.length} plated`}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["serving_plate", "serving_bowl"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => dispatch({ type: "SET_PLATING_VESSEL", vessel: v })}
              className={cn(
                "rounded-lg border px-2 py-1 text-[10px] font-medium cursor-pointer",
                state.platingVessel === v
                  ? "border-primary bg-primary-soft text-primary font-semibold"
                  : "border-border bg-surface text-muted-foreground"
              )}
            >
              {KITCHEN_TOOLS[v].shortName}
            </button>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-[11px] ml-auto"
            onClick={() => dispatch({ type: "TRANSFER_ALL_TO_PLATING", now: Date.now() })}
          >
            Transfer All
          </Button>
        </div>

        {/* Arrangement Style */}
        <div className="flex items-center gap-1">
          <span className="mr-1 text-[10px] font-medium text-muted-foreground">Style:</span>
          {(["classic", "composed", "artistic"] as const).map((arr) => (
            <button
              key={arr}
              type="button"
              onClick={() => dispatch({ type: "SET_ARRANGEMENT", arrangement: arr })}
              className={cn(
                "rounded-md border px-2 py-0.5 text-[10px] capitalize transition-colors cursor-pointer",
                state.platingArrangement === arr
                  ? "border-secondary bg-secondary-soft text-secondary font-semibold"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground"
              )}
            >
              {arr}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1">
          {GARNISH_OPTIONS.map((g) => {
            const active = state.garnishes.includes(g.id as GarnishId);
            return (
              <button
                key={g.id}
                type="button"
                title={g.description}
                onClick={() =>
                  dispatch({
                    type: "TOGGLE_GARNISH",
                    garnish: g.id,
                    now: Date.now(),
                  })
                }
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer",
                  active
                    ? "border-secondary bg-secondary-soft text-secondary"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground"
                )}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: g.color }}
                />
                {g.label}
              </button>
            );
          })}
        </div>

        <Button
          variant="primary"
          size="sm"
          className="h-8 w-full text-xs"
          onClick={() => dispatch({ type: "FINALIZE_PLATE", now: Date.now() })}
        >
          {state.platingFinalized ? "✓ Presentation Finalized" : "Finalize Dish Presentation"}
        </Button>
      </div>
    </div>
  );
}
