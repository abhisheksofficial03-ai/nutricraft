"use client";

import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { KitchenIngredientObject } from "@/components/kitchen/kitchen-geometries";
import { KitchenStationsArchitecture } from "@/components/kitchen/kitchen-stations";
import {
  HandheldUtensil,
  KnifeTool,
  MeasuringCupTool,
} from "@/components/kitchen/kitchen-utensils";
import {
  KITCHEN_STATIONS,
  KITCHEN_TOOLS,
  OVERVIEW_CAMERA,
  type CameraViewId,
  type KitchenToolId,
  type StationId,
} from "@/lib/kitchen/catalog";
import type { KitchenState } from "@/lib/kitchen/engine";

function CameraRig({
  viewId,
  platingFinalized,
  controlsRef,
}: {
  viewId: CameraViewId;
  platingFinalized: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const isTweening = useRef(false);
  const desiredPos = useRef(new Vector3(...OVERVIEW_CAMERA.position));
  const desiredTarget = useRef(new Vector3(...OVERVIEW_CAMERA.target));

  useEffect(() => {
    const preset: {
      position: readonly [number, number, number];
      target: readonly [number, number, number];
    } =
      platingFinalized && viewId === "plating"
        ? { position: [3.2, 1.92, 2.05], target: [3.22, 1.04, 0.1] }
        : viewId === "overview"
        ? OVERVIEW_CAMERA
        : {
            position: KITCHEN_STATIONS[viewId].cameraPosition,
            target: KITCHEN_STATIONS[viewId].cameraTarget,
          };
    desiredPos.current.set(preset.position[0], preset.position[1], preset.position[2]);
    desiredTarget.current.set(preset.target[0], preset.target[1], preset.target[2]);
    isTweening.current = true;
  }, [viewId, platingFinalized]);

  useFrame((_, delta) => {
    if (!isTweening.current || !controlsRef.current) return;
    const s = Math.min(1, delta * 5.2);
    camera.position.lerp(desiredPos.current, s);
    controlsRef.current.target.lerp(desiredTarget.current, s);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.04 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.04
    ) {
      isTweening.current = false;
    }
  });

  return null;
}

function CookingTicker({
  isCooking,
  onTick,
}: {
  isCooking: boolean;
  onTick: (deltaSec: number) => void;
}) {
  const accRef = useRef(0);
  useFrame((_, delta) => {
    if (!isCooking) {
      accRef.current = 0;
      return;
    }
    accRef.current += delta;
    if (accRef.current >= 0.25) {
      onTick(accRef.current);
      accRef.current = 0;
    }
  });
  return null;
}

function stationFromWorldX(x: number): StationId {
  if (x < -2.48) return "pantry";
  if (x < -0.82) return "cutting";
  if (x < 0.82) return "mixing";
  if (x < 2.48) return "cooking";
  return "plating";
}

function platedSlotOffset(
  idx: number,
  total: number,
  arrangement: KitchenState["platingArrangement"]
): [number, number] {
  if (arrangement === "classic") {
    const angle = (idx / Math.max(1, total)) * Math.PI * 2;
    const r = total <= 1 ? 0 : 0.16;
    return [Math.cos(angle) * r, Math.sin(angle) * r];
  }
  if (arrangement === "artistic") {
    const t = idx - (total - 1) / 2;
    return [t * 0.11, -t * 0.07];
  }
  // composed (balanced quadrant layout)
  const presets: readonly [number, number][] = [
    [-0.14, 0.05],
    [0.13, -0.04],
    [-0.02, -0.14],
    [0.06, 0.13],
    [0.0, 0.0],
  ];
  return presets[idx % presets.length]!;
}

export function KitchenScene({
  state,
  isDark,
  onSelectItem,
  onSelectTool,
  onDropAtStation,
  onMoveHeldItem,
  onCookTick,
}: {
  state: KitchenState;
  isDark: boolean;
  onSelectItem: (uid: string | null) => void;
  onSelectTool: (id: KitchenToolId) => void;
  onDropAtStation: (station: StationId) => void;
  onMoveHeldItem: (uid: string, station: StationId, offsetX: number, offsetZ: number) => void;
  onCookTick: (deltaSec: number) => void;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const draggingRef = useRef(false);

  // Release OrbitControls if component unmounts or held item is cleared
  useEffect(() => {
    if (!state.heldItemId && controlsRef.current) {
      draggingRef.current = false;
      controlsRef.current.enabled = true;
    }
  }, [state.heldItemId]);

  const mixBlendColor = useMemo(() => {
    const mixItems = state.items.filter((i) => i.station === "mixing");
    if (mixItems.length === 0) return "#d8c499";
    return mixItems[0]!.ingredient.colorHex || "#68b888";
  }, [state.items]);

  const anim = state.animation;
  const platedItems = state.items.filter((i) => i.station === "plating");

  const handleCounterPointerMove = (pointX: number, pointZ: number) => {
    if (!state.heldItemId || !draggingRef.current) return;
    const clampedX = Math.max(-4.0, Math.min(4.0, pointX));
    const clampedZ = Math.max(-0.95, Math.min(0.95, pointZ));
    const targetStation = stationFromWorldX(clampedX);
    const held = state.items.find((i) => i.uid === state.heldItemId);
    if (!held) return;
    const baseSlot =
      KITCHEN_STATIONS[targetStation].slotPositions[
        held.slotIndex % KITCHEN_STATIONS[targetStation].slotPositions.length
      ]!;
    onMoveHeldItem(
      held.uid,
      targetStation,
      Number((clampedX - baseSlot[0]).toFixed(3)),
      Number((clampedZ - baseSlot[2]).toFixed(3))
    );
  };

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[1.75rem] bg-surface-muted">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: OVERVIEW_CAMERA.position, fov: 39 }}
        onPointerMissed={() => onSelectItem(null)}
        onPointerUp={() => {
          if (draggingRef.current && controlsRef.current) {
            draggingRef.current = false;
            controlsRef.current.enabled = true;
          }
        }}
      >
        <color attach="background" args={[isDark ? "#1a1511" : "#f3ece1"]} />
        <fog attach="fog" args={[isDark ? "#1a1511" : "#f3ece1", 11, 23]} />

        <ambientLight intensity={isDark ? 0.8 : 0.86} />
        <directionalLight
          position={[5, 7, 5]}
          intensity={isDark ? 1.55 : 1.65}
          color={isDark ? "#ffe4c4" : "#fff7ea"}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
        />
        <pointLight position={[-3.0, 3.0, 2.0]} intensity={isDark ? 1.6 : 0.85} color="#ffe6bf" />
        <pointLight position={[1.65, 2.5, 1.6]} intensity={state.isCooking ? 2.8 : 1.3} color="#ffc07c" />
        <pointLight
          position={[3.35, state.platingFinalized ? 2.0 : 2.4, state.platingFinalized ? 0.8 : 1.4]}
          intensity={state.platingFinalized ? 2.8 : isDark ? 1.5 : 0.9}
          color={state.platingFinalized ? "#fff1cb" : "#fff2dc"}
        />

        <CameraRig
          viewId={state.activeStation}
          platingFinalized={state.platingFinalized}
          controlsRef={controlsRef}
        />
        <CookingTicker isCooking={state.isCooking} onTick={onCookTick} />

        {/* Invisible countertop drag plane active ONLY while an object is held */}
        {state.heldItemId ? (
          <mesh
            position={[0, 0.99, 0.02]}
            rotation={[-Math.PI / 2, 0, 0]}
            onPointerDown={(e) => {
              e.stopPropagation();
              draggingRef.current = true;
              if (controlsRef.current) controlsRef.current.enabled = false;
              handleCounterPointerMove(e.point.x, e.point.z);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              e.stopPropagation();
              handleCounterPointerMove(e.point.x, e.point.z);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              draggingRef.current = false;
              if (controlsRef.current) controlsRef.current.enabled = true;
            }}
          >
            <planeGeometry args={[8.8, 2.4]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        ) : null}

        <KitchenStationsArchitecture
          isDark={isDark}
          activeStation={state.activeStation}
          heldItemActive={state.heldItemId !== null}
          mixBowl={state.mixBowl}
          mixComplete={state.mixComplete}
          mixBlendColor={mixBlendColor}
          activeCookware={state.activeCookware}
          isCooking={state.isCooking}
          cookMethod={state.cookMethod}
          heatLevel={state.heatLevel}
          platingVessel={state.platingVessel}
          garnishes={state.garnishes}
          platingFinalized={state.platingFinalized}
          onSelectTool={onSelectTool}
          onSelectStationDrop={onDropAtStation}
        />

        {/* Interactive Utensils & Equipment across stations */}
        <KnifeTool
          id="chef_knife"
          position={KITCHEN_TOOLS.chef_knife.position}
          isLarge
          active={state.activeTool === "chef_knife"}
          isAnimating={anim?.type === "cut" && anim.toolId === "chef_knife"}
          onSelect={onSelectTool}
        />
        <KnifeTool
          id="paring_knife"
          position={KITCHEN_TOOLS.paring_knife.position}
          isLarge={false}
          active={state.activeTool === "paring_knife"}
          isAnimating={anim?.type === "cut" && anim.toolId === "paring_knife"}
          onSelect={onSelectTool}
        />
        <MeasuringCupTool
          position={KITCHEN_TOOLS.measuring_cup.position}
          active={state.activeTool === "measuring_cup"}
          onSelect={onSelectTool}
        />
        <HandheldUtensil
          id="measuring_spoon"
          position={KITCHEN_TOOLS.measuring_spoon.position}
          active={state.activeTool === "measuring_spoon"}
          animType={anim?.type ?? null}
          isAnimating={anim?.type === "measure" && anim.toolId === "measuring_spoon"}
          onSelect={onSelectTool}
        />
        <HandheldUtensil
          id="whisk"
          position={KITCHEN_TOOLS.whisk.position}
          active={state.activeTool === "whisk"}
          animType={anim?.type ?? null}
          isAnimating={anim?.type === "mix" && anim.toolId === "whisk"}
          onSelect={onSelectTool}
        />
        <HandheldUtensil
          id="wooden_spoon"
          position={KITCHEN_TOOLS.wooden_spoon.position}
          active={state.activeTool === "wooden_spoon"}
          animType={anim?.type ?? null}
          isAnimating={(anim?.type === "mix" || anim?.type === "cook_stir") && anim.toolId === "wooden_spoon"}
          onSelect={onSelectTool}
        />
        <HandheldUtensil
          id="spatula"
          position={KITCHEN_TOOLS.spatula.position}
          active={state.activeTool === "spatula"}
          animType={anim?.type ?? null}
          isAnimating={(anim?.type === "cook_stir" || anim?.type === "mix") && anim.toolId === "spatula"}
          onSelect={onSelectTool}
        />
        <HandheldUtensil
          id="tongs"
          position={KITCHEN_TOOLS.tongs.position}
          active={state.activeTool === "tongs"}
          animType={anim?.type ?? null}
          isAnimating={(anim?.type === "cook_stir" || anim?.type === "plate") && anim.toolId === "tongs"}
          onSelect={onSelectTool}
        />
        <HandheldUtensil
          id="ladle"
          position={KITCHEN_TOOLS.ladle.position}
          active={state.activeTool === "ladle"}
          animType={anim?.type ?? null}
          isAnimating={anim?.type === "cook_stir" && anim.toolId === "ladle"}
          onSelect={onSelectTool}
        />
        <HandheldUtensil
          id="garnish_tweezers"
          position={KITCHEN_TOOLS.garnish_tweezers.position}
          active={state.activeTool === "garnish_tweezers"}
          animType={anim?.type ?? null}
          isAnimating={anim?.type === "garnish"}
          onSelect={onSelectTool}
        />

        {/* Dynamic Ingredient Objects across all 5 stations */}
        {state.items.map((item) => {
          const stationDef = KITCHEN_STATIONS[item.station];
          const baseSlot = stationDef.slotPositions[item.slotIndex % stationDef.slotPositions.length]!;
          // Adjust height neatly when inside active cookware / mixing bowl / plating vessel
          let y = baseSlot[1];
          if (item.station === "plating" && state.platingVessel === "serving_bowl") {
            y = 1.12;
          } else if (item.station === "mixing" && state.mixBowl === "prep_bowl") {
            y = 1.05;
          }
          let pos: [number, number, number] = [baseSlot[0], y, baseSlot[2]];
          if (item.station === "plating") {
            const platedIdx = platedItems.findIndex((p) => p.uid === item.uid);
            const [ox, oz] = platedSlotOffset(platedIdx, platedItems.length, state.platingArrangement);
            const vesselCenter: [number, number] =
              state.platingVessel === "serving_bowl" ? [3.62, -0.34] : [3.2, 0.14];
            pos = [vesselCenter[0] + ox, state.platingVessel === "serving_bowl" ? 1.12 : 1.03, vesselCenter[1] + oz];
          }
          return (
            <KitchenIngredientObject
              key={item.uid}
              item={item}
              position={pos}
              isSelected={state.selectedItemId === item.uid}
              isHeld={state.heldItemId === item.uid}
              isCuttingActive={anim?.type === "cut" && anim.targetItemId === item.uid}
              onSelect={(uid) => onSelectItem(uid)}
            />
          );
        })}

        <ContactShadows
          position={[0, 0.01, 0]}
          opacity={isDark ? 0.5 : 0.28}
          scale={15}
          blur={2.2}
          far={4}
        />

        <OrbitControls
          ref={controlsRef}
          makeDefault
          target={OVERVIEW_CAMERA.target}
          enablePan={false}
          minDistance={2.2}
          maxDistance={10.5}
          minPolarAngle={0.32}
          maxPolarAngle={Math.PI / 2 - 0.1}
        />
      </Canvas>
    </div>
  );
}
