"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Mesh } from "three";
import {
  KITCHEN_STATIONS,
  type GarnishId,
  type KitchenToolId,
  type StationId,
} from "@/lib/kitchen/catalog";

/** Rising animated steam puffs above active cooking station */
export function CookingSteam({
  position,
  active,
  heatLevel,
}: {
  position: [number, number, number];
  active: boolean;
  heatLevel: number;
}) {
  const refs = useRef<Array<Mesh | null>>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    refs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      if (!active || heatLevel === 0) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const cycle = ((t * (0.45 + heatLevel * 0.14) + idx * 0.27) % 1);
      mesh.position.y = cycle * 0.72;
      mesh.position.x = Math.sin(t * 2 + idx * 1.4) * 0.09;
      mesh.position.z = Math.cos(t * 1.8 + idx) * 0.07;
      const s = 0.65 + cycle * 1.25;
      mesh.scale.setScalar(s);
    });
  });

  return (
    <group position={position}>
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.075, 10, 8]} />
          <meshBasicMaterial color="#f5f0e8" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Garnish visual layers rendered directly onto the plated dish */
export function PlatedGarnishes({
  position,
  garnishes,
}: {
  position: [number, number, number];
  garnishes: readonly GarnishId[];
}) {
  return (
    <group position={position}>
      {garnishes.includes("herb_oil") ? (
        <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.31, 0.34, 32]} />
          <meshBasicMaterial color="#7ea134" transparent opacity={0.85} />
        </mesh>
      ) : null}

      {garnishes.includes("micro_herbs") ? (
        <group position={[0, 0.16, 0]}>
          {([
            [-0.12, 0, 0.05],
            [0.09, 0.02, -0.06],
            [0.02, 0.04, 0.08],
            [-0.05, 0.03, -0.09],
            [0.14, 0, 0.04],
          ] as const).map((p, i) => (
            <mesh key={i} position={p} rotation={[0.3, i * 1.1, 0.2]} scale={[1.2, 0.35, 0.8]}>
              <sphereGeometry args={[0.032, 8, 6]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#3f8c4f" : "#63b36d"} roughness={0.65} />
            </mesh>
          ))}
        </group>
      ) : null}

      {garnishes.includes("lemon_wedge") ? (
        <mesh position={[0.26, 0.085, 0.12]} rotation={[0.3, -0.5, 0.25]} castShadow>
          <cylinderGeometry args={[0.095, 0.095, 0.035, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#f1cf4d" roughness={0.42} />
        </mesh>
      ) : null}

      {garnishes.includes("toasted_sesame") ? (
        <group position={[0, 0.15, 0]}>
          {([
            [-0.16, 0, -0.04],
            [-0.08, 0.01, 0.12],
            [0.06, 0.02, -0.11],
            [0.13, 0.01, 0.08],
            [0, 0.03, 0.02],
          ] as const).map((p, i) => (
            <mesh key={i} position={p}>
              <sphereGeometry args={[0.014, 6, 6]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#d9b97e" : "#5c4128"} />
            </mesh>
          ))}
        </group>
      ) : null}

      {garnishes.includes("flaky_salt") ? (
        <group position={[0, 0.155, 0]}>
          {([
            [-0.04, 0, 0.03],
            [0.05, 0, -0.03],
            [0.01, 0.01, 0.09],
            [-0.1, 0, -0.06],
          ] as const).map((p, i) => (
            <mesh key={i} position={p} rotation={[0.4, i, 0.2]}>
              <octahedronGeometry args={[0.014, 0]} />
              <meshStandardMaterial color="#ffffff" roughness={0.25} />
            </mesh>
          ))}
        </group>
      ) : null}

      {garnishes.includes("cracked_pepper") ? (
        <group position={[0, 0.152, 0]}>
          {([
            [-0.14, 0, 0.07],
            [0.11, 0, -0.09],
            [0.03, 0.01, 0.12],
            [-0.02, 0.02, -0.02],
          ] as const).map((p, i) => (
            <mesh key={i} position={p}>
              <boxGeometry args={[0.014, 0.012, 0.014]} />
              <meshStandardMaterial color="#211d1a" roughness={0.85} />
            </mesh>
          ))}
        </group>
      ) : null}
    </group>
  );
}

/** Subtle glowing station floor pad for moving/placing held objects */
function StationDropPad({
  stationId,
  width,
  depth,
  position,
  isHighlighted,
  isHeldActive,
  onSelectStation,
}: {
  stationId: StationId;
  width: number;
  depth: number;
  position: [number, number, number];
  isHighlighted: boolean;
  isHeldActive: boolean;
  onSelectStation: (station: StationId) => void;
}) {
  const accent = KITCHEN_STATIONS[stationId].accentColor;
  const show = isHeldActive || isHighlighted;

  return (
    <mesh
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      onClick={(e) => {
        if (!isHeldActive) return;
        e.stopPropagation();
        onSelectStation(stationId);
      }}
    >
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial
        color={accent}
        transparent
        opacity={show ? (isHighlighted ? 0.24 : 0.14) : 0}
        depthWrite={false}
      />
    </mesh>
  );
}

export function KitchenStationsArchitecture({
  isDark,
  activeStation,
  heldItemActive,
  mixBowl,
  mixComplete,
  mixBlendColor,
  activeCookware,
  isCooking,
  cookMethod,
  heatLevel,
  platingVessel,
  garnishes,
  platingFinalized,
  onSelectTool,
  onSelectStationDrop,
}: {
  isDark: boolean;
  activeStation: "overview" | StationId;
  heldItemActive: boolean;
  mixBowl: "mixing_bowl" | "prep_bowl";
  mixComplete: boolean;
  mixBlendColor: string;
  activeCookware: "frying_pan" | "saucepan" | "cooking_pot";
  isCooking: boolean;
  cookMethod: string;
  heatLevel: number;
  platingVessel: "serving_plate" | "serving_bowl";
  garnishes: readonly GarnishId[];
  platingFinalized: boolean;
  onSelectTool: (id: KitchenToolId) => void;
  onSelectStationDrop: (station: StationId) => void;
}) {
  const mixRef = useRef<Group>(null);
  const plateHaloRef = useRef<Mesh>(null);
  const burnerGlowRef = useRef<Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (mixRef.current && mixComplete) {
      mixRef.current.rotation.y = Math.sin(t * 0.6) * 0.08;
    }
    if (plateHaloRef.current && platingFinalized) {
      const pulse = 1 + Math.sin(t * 2.2) * 0.035;
      plateHaloRef.current.scale.set(pulse, pulse, 1);
    }
    if (burnerGlowRef.current && isCooking && heatLevel > 0) {
      const pulse = 0.78 + Math.sin(t * (3.5 + heatLevel * 1.4)) * 0.18;
      burnerGlowRef.current.scale.set(1, 1, 1);
      const mat = burnerGlowRef.current.material as { opacity?: number };
      if (typeof mat.opacity === "number") mat.opacity = pulse;
    }
  });

  const wallColor = isDark ? "#201b16" : "#f4ede2";
  const backsplashColor = isDark ? "#2b2520" : "#e6dfd4";
  const floorColor = isDark ? "#17120e" : "#cbb496";
  const cabinetColor = isDark ? "#3b2c20" : "#b8895a";
  const cabinetPanel = isDark ? "#4a3728" : "#c7996a";
  const counterColor = isDark ? "#38322c" : "#f5efe6";
  const marbleColor = isDark ? "#46413b" : "#faf7f2";

  return (
    <group>
      {/* Room Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 18]} />
        <meshStandardMaterial color={floorColor} roughness={0.78} />
      </mesh>

      {/* Back Wall */}
      <mesh position={[0, 3.0, -2.15]} receiveShadow>
        <boxGeometry args={[22, 6.0, 0.25]} />
        <meshStandardMaterial color={wallColor} roughness={0.92} />
      </mesh>

      {/* Tile Backsplash Band */}
      <mesh position={[0, 1.56, -2.0]} receiveShadow>
        <boxGeometry args={[10.2, 1.45, 0.08]} />
        <meshStandardMaterial color={backsplashColor} roughness={0.58} />
      </mesh>

      {/* Floating Warm Oak Overhead Shelf */}
      <RoundedBox args={[8.4, 0.1, 0.48]} position={[0, 2.38, -1.8]} radius={0.02} castShadow receiveShadow>
        <meshStandardMaterial color={cabinetColor} roughness={0.65} />
      </RoundedBox>

      {/* Magnetic Knife Rail behind Cutting Station */}
      <mesh position={[-1.55, 1.72, -1.94]} castShadow>
        <boxGeometry args={[1.35, 0.09, 0.04]} />
        <meshStandardMaterial color="#3c2d20" roughness={0.5} />
      </mesh>

      {/* Main Panoramic Island Base Cabinet */}
      <RoundedBox args={[8.5, 0.84, 2.15]} position={[0, 0.42, 0.02]} radius={0.03} castShadow receiveShadow>
        <meshStandardMaterial color={cabinetColor} roughness={0.68} />
      </RoundedBox>

      {/* 5 Cabinet Doors with Brass Pulls aligned to stations */}
      {[-3.3, -1.65, 0, 1.65, 3.3].map((x) => (
        <group key={x} position={[x, 0.42, 1.1]}>
          <mesh>
            <boxGeometry args={[1.48, 0.68, 0.03]} />
            <meshStandardMaterial color={cabinetPanel} roughness={0.64} />
          </mesh>
          <mesh position={[0, 0.21, 0.03]}>
            <boxGeometry args={[0.38, 0.03, 0.035]} />
            <meshStandardMaterial color="#cfa04d" metalness={0.75} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Main Honed Limestone Countertop */}
      <RoundedBox args={[8.9, 0.12, 2.45]} position={[0, 0.89, 0.02]} radius={0.03} castShadow receiveShadow>
        <meshStandardMaterial color={counterColor} roughness={0.46} />
      </RoundedBox>

      {/* Station divider trim strips */}
      {[-2.48, -0.82, 0.82, 2.48].map((x) => (
        <mesh key={x} position={[x, 0.955, 0.02]} receiveShadow>
          <boxGeometry args={[0.022, 0.008, 2.1]} />
          <meshStandardMaterial color={isDark ? "#594b3d" : "#d8cec0"} roughness={0.55} />
        </mesh>
      ))}

      {/* === STATION 1: PANTRY & INGREDIENT STORAGE (Left: X = -3.3) === */}
      <group position={[-3.3, 0.95, 0]}>
        {/* Wooden pantry shelf crate on back left */}
        <RoundedBox args={[1.38, 0.08, 0.85]} position={[0, 0.04, -0.62]} radius={0.015} castShadow receiveShadow>
          <meshStandardMaterial color="#7d5636" roughness={0.72} />
        </RoundedBox>
        {/* Pantry storage jars on shelf */}
        {[
          { x: -0.45, color: "#d8c499", h: 0.28 },
          { x: -0.15, color: "#c84b31", h: 0.24 },
          { x: 0.15, color: "#3a7d44", h: 0.26 },
          { x: 0.45, color: "#d48c20", h: 0.3 },
        ].map((jar, i) => (
          <group key={i} position={[jar.x, 0.08 + jar.h / 2, -0.62]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.095, 0.095, jar.h, 16]} />
              <meshStandardMaterial color={jar.color} roughness={0.38} />
            </mesh>
            <mesh position={[0, jar.h / 2 + 0.02, 0]}>
              <cylinderGeometry args={[0.09, 0.09, 0.04, 16]} />
              <meshStandardMaterial color="#b9935a" metalness={0.65} roughness={0.28} />
            </mesh>
          </group>
        ))}
        {/* Open slatted produce tray */}
        <RoundedBox args={[1.32, 0.04, 0.95]} position={[0, 0.02, 0.22]} radius={0.01} receiveShadow>
          <meshStandardMaterial color="#8f643e" roughness={0.78} />
        </RoundedBox>
      </group>

      {/* === STATION 2: CUTTING & PREPARATION (X = -1.7) === */}
      <group
        position={[-1.7, 0.955, 0.08]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectTool("cutting_board");
        }}
      >
        <RoundedBox args={[1.36, 0.055, 0.98]} radius={0.016} castShadow receiveShadow>
          <meshStandardMaterial color="#6e472b" roughness={0.7} />
        </RoundedBox>
        {/* Juice groove detail */}
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[1.18, 0.004, 0.8]} />
          <meshStandardMaterial color="#593720" roughness={0.78} />
        </mesh>
      </group>

      {/* Prep Bowl next to Cutting Board */}
      <group
        position={[-0.95, 0.955, -0.26]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectTool("prep_bowl");
        }}
      >
        <mesh position={[0, 0.075, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.21, 0.145, 0.15, 24]} />
          <meshStandardMaterial
            color={mixBowl === "prep_bowl" ? "#e4c9a8" : "#efe8dc"}
            roughness={0.34}
          />
        </mesh>
        <mesh position={[0, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.185, 24]} />
          <meshStandardMaterial color={isDark ? "#2d2620" : "#e3d9c9"} roughness={0.8} />
        </mesh>
      </group>

      {/* === STATION 3: MIXING & MEASURING (X = 0.0) === */}
      <group
        ref={mixRef}
        position={[0, 0.955, 0.06]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectTool("mixing_bowl");
        }}
      >
        <mesh position={[0, 0.115, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.28, 0.23, 32]} />
          <meshStandardMaterial
            color={mixBowl === "mixing_bowl" ? "#f8f3ea" : "#dfd5c6"}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.375, 32]} />
          <meshStandardMaterial
            color={mixComplete ? mixBlendColor : isDark ? "#2c251f" : "#dfd5c5"}
            roughness={mixComplete ? 0.45 : 0.8}
          />
        </mesh>
        {/* Rim highlight ring when selected */}
        {mixBowl === "mixing_bowl" ? (
          <mesh position={[0, 0.232, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.38, 0.415, 32]} />
            <meshStandardMaterial color="#2a6041" transparent opacity={0.55} />
          </mesh>
        ) : null}
      </group>

      {/* === STATION 4: DUAL-BURNER COOKING RANGE (X = 1.65) === */}
      <group position={[1.65, 0.955, 0.06]}>
        {/* Glass induction cooktop */}
        <RoundedBox args={[1.48, 0.025, 1.18]} radius={0.012} receiveShadow>
          <meshStandardMaterial color="#1e1c1b" roughness={0.22} metalness={0.35} />
        </RoundedBox>

        {/* Left Burner Ring */}
        <mesh ref={burnerGlowRef} position={[-0.33, 0.016, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.28, 0.36, 32]} />
          <meshBasicMaterial
            color={
              isCooking && activeCookware === "frying_pan"
                ? heatLevel >= 3
                  ? "#ff5526"
                  : "#e47154"
                : heatLevel > 0
                ? "#b8553a"
                : "#4a4540"
            }
            transparent
            opacity={isCooking && activeCookware === "frying_pan" ? 0.95 : 0.5}
          />
        </mesh>

        {/* Simmering liquid shimmer inside active cookware */}
        {isCooking && (cookMethod === "boil" || cookMethod === "simmer") ? (
          <mesh
            position={
              activeCookware === "frying_pan"
                ? [-0.33, 0.095, 0.08]
                : activeCookware === "saucepan"
                ? [0.39, 0.165, -0.32]
                : [0.39, 0.21, 0.22]
            }
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[activeCookware === "frying_pan" ? 0.3 : 0.18, 24]} />
            <meshBasicMaterial color="#e8c882" transparent opacity={0.42} />
          </mesh>
        ) : null}

        {/* Right Burner Ring (rear) */}
        <mesh position={[0.39, 0.016, -0.32]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2, 0.25, 28]} />
          <meshBasicMaterial
            color={isCooking && activeCookware === "saucepan" ? "#e47154" : "#4a4540"}
            transparent
            opacity={isCooking && activeCookware === "saucepan" ? 0.95 : 0.45}
          />
        </mesh>

        {/* Cast-Iron Frying Pan (left front burner) */}
        <group
          position={[-0.33, 0.055, 0.08]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectTool("frying_pan");
          }}
        >
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.38, 0.1, 30]} />
            <meshStandardMaterial color={activeCookware === "frying_pan" ? "#262321" : "#383431"} roughness={0.5} metalness={0.68} />
          </mesh>
          <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.375, 28]} />
            <meshStandardMaterial color="#1f1c1a" roughness={0.6} />
          </mesh>
          <mesh position={[-0.56, 0.045, 0]} rotation={[0, 0, -0.15]} castShadow>
            <boxGeometry args={[0.36, 0.03, 0.08]} />
            <meshStandardMaterial color="#2a2623" roughness={0.55} metalness={0.65} />
          </mesh>
          <CookingSteam
            position={[0, 0.12, 0]}
            active={isCooking && activeCookware === "frying_pan"}
            heatLevel={heatLevel}
          />
        </group>

        {/* Copper Saucepan (rear right burner) */}
        <group
          position={[0.39, 0.095, -0.32]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectTool("saucepan");
          }}
        >
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.22, 0.21, 0.17, 24]} />
            <meshStandardMaterial color="#c4784a" metalness={0.76} roughness={0.28} />
          </mesh>
          <mesh position={[0.32, 0.04, 0]} rotation={[0, 0, 0.12]} castShadow>
            <boxGeometry args={[0.26, 0.024, 0.045]} />
            <meshStandardMaterial color="#3b2f26" roughness={0.6} />
          </mesh>
          <CookingSteam
            position={[0, 0.16, 0]}
            active={isCooking && activeCookware === "saucepan"}
            heatLevel={heatLevel}
          />
        </group>

        {/* Enameled Dutch Oven Pot (front right) */}
        <group
          position={[0.39, 0.115, 0.22]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectTool("cooking_pot");
          }}
        >
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.24, 0.23, 0.22, 24]} />
            <meshStandardMaterial color={activeCookware === "cooking_pot" ? "#2a6041" : "#3b5947"} roughness={0.36} metalness={0.18} />
          </mesh>
          <mesh position={[-0.28, 0.04, 0]} castShadow>
            <boxGeometry args={[0.08, 0.03, 0.09]} />
            <meshStandardMaterial color="#2a2a28" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0.28, 0.04, 0]} castShadow>
            <boxGeometry args={[0.08, 0.03, 0.09]} />
            <meshStandardMaterial color="#2a2a28" metalness={0.6} roughness={0.4} />
          </mesh>
          <CookingSteam
            position={[0, 0.18, 0]}
            active={isCooking && activeCookware === "cooking_pot"}
            heatLevel={heatLevel}
          />
        </group>
      </group>

      {/* === STATION 5: PLATING & DECORATING (Right: X = 3.35) === */}
      <group position={[3.35, 0.955, 0]}>
        {/* Elevated honed marble plating slab */}
        <RoundedBox args={[1.6, 0.032, 1.35]} position={[0, 0.016, 0]} radius={0.01} receiveShadow>
          <meshStandardMaterial color={marbleColor} roughness={0.28} metalness={0.04} />
        </RoundedBox>

        {/* Stoneware Dinner Plate */}
        <group
          position={[-0.15, 0.035, 0.14]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectTool("serving_plate");
          }}
        >
          <mesh position={[0, 0.015, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.45, 0.36, 0.03, 36]} />
            <meshStandardMaterial
              color={platingVessel === "serving_plate" ? "#faf5ec" : "#e3d9c8"}
              roughness={0.32}
            />
          </mesh>
          <mesh position={[0, 0.031, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.37, 0.44, 36]} />
            <meshStandardMaterial
              color={platingFinalized ? "#cfa04d" : "#d8cebe"}
              roughness={0.4}
            />
          </mesh>
          {platingFinalized && platingVessel === "serving_plate" ? (
            <mesh ref={plateHaloRef} position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.48, 0.53, 40]} />
              <meshBasicMaterial color="#e8b34b" transparent opacity={0.62} />
            </mesh>
          ) : null}
          {platingVessel === "serving_plate" ? (
            <PlatedGarnishes position={[0, 0.018, 0]} garnishes={garnishes} />
          ) : null}
        </group>

        {/* Deep Serving Bowl */}
        <group
          position={[0.27, 0.035, -0.34]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectTool("serving_bowl");
          }}
        >
          <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.29, 0.18, 0.18, 28]} />
            <meshStandardMaterial
              color={platingVessel === "serving_bowl" ? "#faf5ec" : "#e3d9c8"}
              roughness={0.32}
            />
          </mesh>
          {platingVessel === "serving_bowl" ? (
            <PlatedGarnishes position={[0, 0.1, 0]} garnishes={garnishes} />
          ) : null}
        </group>
      </group>

      {/* Overhead Brass Pendant Lights */}
      {[-2.8, -1.0, 0.8, 2.7].map((x) => (
        <group key={x} position={[x, 3.25, 0]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.9, 8]} />
            <meshStandardMaterial color="#2e2925" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh>
            <coneGeometry args={[0.22, 0.22, 24, 1, true]} />
            <meshStandardMaterial color="#b98f46" metalness={0.7} roughness={0.3} side={2} />
          </mesh>
          <mesh position={[0, -0.05, 0]}>
            <sphereGeometry args={[0.072, 16, 12]} />
            <meshStandardMaterial emissive="#ffdf9e" emissiveIntensity={1.6} color="#fff6e0" />
          </mesh>
        </group>
      ))}

      {/* Shelf Decor (herbs, ceramics, oils) */}
      <group position={[-2.9, 2.43, -1.8]}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.09, 0.3, 16]} />
          <meshStandardMaterial color="#b86b49" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow>
          <sphereGeometry args={[0.16, 14, 12]} />
          <meshStandardMaterial color="#3c7a49" roughness={0.7} />
        </mesh>
      </group>
      <group position={[0.9, 2.43, -1.8]}>
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.36, 16]} />
          <meshStandardMaterial color="#e8decb" roughness={0.35} />
        </mesh>
      </group>
      <group position={[2.8, 2.43, -1.8]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.1, 0.28, 16]} />
          <meshStandardMaterial color="#b86b49" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.33, 0]} castShadow>
          <sphereGeometry args={[0.14, 14, 12]} />
          <meshStandardMaterial color="#4e8f52" roughness={0.72} />
        </mesh>
      </group>

      {/* Interactive Drop Zone Pads when an item is held or station focused */}
      {([
        { id: "pantry" as const, x: -3.3, w: 1.55 },
        { id: "cutting" as const, x: -1.65, w: 1.55 },
        { id: "mixing" as const, x: 0.0, w: 1.55 },
        { id: "cooking" as const, x: 1.65, w: 1.55 },
        { id: "plating" as const, x: 3.3, w: 1.55 },
      ]).map((pad) => (
        <StationDropPad
          key={pad.id}
          stationId={pad.id}
          width={pad.w}
          depth={1.85}
          position={[pad.x, 0.96, 0.06]}
          isHighlighted={activeStation === pad.id}
          isHeldActive={heldItemActive}
          onSelectStation={onSelectStationDrop}
        />
      ))}
    </group>
  );
}
