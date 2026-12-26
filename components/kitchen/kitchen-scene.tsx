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
  controlsRef,
}: {
  viewId: CameraViewId;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const isTweening = useRef(false);
  const desiredPos = useRef(new Vector3(...OVERVIEW_CAMERA.position));
  const desiredTarget = useRef(new Vector3(...OVERVIEW_CAMERA.target));

  useEffect(() => {
    const preset =
      viewId === "overview"
        ? OVERVIEW_CAMERA
        : {
            position: KITCHEN_STATIONS[viewId].cameraPosition,
            target: KITCHEN_STATIONS[viewId].cameraTarget,
          };
    desiredPos.current.set(...preset.position);
    desiredTarget.current.set(...preset.target);
    isTweening.current = true;
  }, [viewId]);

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

export function KitchenScene({
  state,
  isDark,
  onSelectItem,
  onSelectTool,
  onDropAtStation,
  onCookTick,
}: {
  state: KitchenState;
  isDark: boolean;
  onSelectItem: (uid: string | null) => void;
  onSelectTool: (id: KitchenToolId) => void;
  onDropAtStation: (station: StationId) => void;
  onCookTick: (deltaSec: number) => void;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const mixBlendColor = useMemo(() => {
    const mixItems = state.items.filter((i) => i.station === "mixing");
    if (mixItems.length === 0) return "#d8c499";
    return mixItems[0]!.ingredient.colorHex || "#68b888";
  }, [state.items]);

  const anim = state.animation;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[1.75rem] bg-surface-muted">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: OVERVIEW_CAMERA.position, fov: 39 }}
        onPointerMissed={() => onSelectItem(null)}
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
        <pointLight position={[1.65, 2.5, 1.6]} intensity={state.isCooking ? 2.4 : 1.3} color="#ffc996" />
        <pointLight position={[3.35, 2.4, 1.4]} intensity={isDark ? 1.5 : 0.9} color="#fff2dc" />

        <CameraRig viewId={state.activeStation} controlsRef={controlsRef} />
        <CookingTicker isCooking={state.isCooking} onTick={onCookTick} />

        <KitchenStationsArchitecture
          isDark={isDark}
          activeStation={state.activeStation}
          heldItemActive={state.heldItemId !== null}
          mixBowl={state.mixBowl}
          mixComplete={state.mixComplete}
          mixBlendColor={mixBlendColor}
          activeCookware={state.activeCookware}
          isCooking={state.isCooking}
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
          const pos: [number, number, number] = [baseSlot[0], y, baseSlot[2]];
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
