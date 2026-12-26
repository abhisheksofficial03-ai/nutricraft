"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group } from "three";
import type { KitchenToolId } from "@/lib/kitchen/catalog";
import type { ActiveKitchenAnimation } from "@/lib/kitchen/engine";

function ToolHighlight({
  active,
  hovered,
  radius = 0.22,
}: {
  active: boolean;
  hovered: boolean;
  radius?: number;
}) {
  if (!active && !hovered) return null;
  return (
    <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius * 0.85, radius, 28]} />
      <meshBasicMaterial color={active ? "#c84b31" : "#d48c20"} transparent opacity={0.88} />
    </mesh>
  );
}

/**
 * Interactive Chef Knife & Paring Knife with real-time chopping motion when active.
 */
export function KnifeTool({
  id,
  position,
  isLarge,
  active,
  isAnimating,
  onSelect,
}: {
  id: KitchenToolId;
  position: [number, number, number];
  isLarge: boolean;
  active: boolean;
  isAnimating: boolean;
  onSelect: (id: KitchenToolId) => void;
}) {
  const ref = useRef<Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const targetX = isAnimating ? -1.7 : position[0];
    const targetY = isAnimating ? 1.18 + Math.abs(Math.sin(t * 18)) * 0.16 : active ? position[1] + 0.04 : position[1];
    const targetZ = isAnimating ? 0.1 : position[2];
    const rotZ = isAnimating ? Math.sin(t * 18) * 0.35 : 0;
    const s = Math.min(1, delta * 10);
    g.position.x += (targetX - g.position.x) * s;
    g.position.y += (targetY - g.position.y) * s;
    g.position.z += (targetZ - g.position.z) * s;
    g.rotation.z += (rotZ - g.rotation.z) * s;
  });

  const bladeLen = isLarge ? 0.44 : 0.25;
  const bladeH = isLarge ? 0.068 : 0.036;

  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      <mesh position={[bladeLen * 0.45, 0.025, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <boxGeometry args={[bladeLen, 0.012, bladeH]} />
        <meshStandardMaterial color="#d8dde0" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[-0.1, 0.028, 0]} castShadow>
        <boxGeometry args={[isLarge ? 0.22 : 0.16, 0.028, 0.038]} />
        <meshStandardMaterial color={active ? "#8f3a25" : "#2f241c"} roughness={0.7} />
      </mesh>
      <ToolHighlight active={active} hovered={hovered} radius={isLarge ? 0.34 : 0.24} />
    </group>
  );
}

/**
 * Animated stirring / turning utensil (Whisk, Wooden Spoon, Spatula, Tongs, Ladle).
 */
export function HandheldUtensil({
  id,
  position,
  active,
  animType,
  isAnimating,
  onSelect,
}: {
  id: "whisk" | "wooden_spoon" | "spatula" | "tongs" | "ladle" | "garnish_tweezers" | "measuring_spoon";
  position: [number, number, number];
  active: boolean;
  animType: ActiveKitchenAnimation["type"] | null;
  isAnimating: boolean;
  onSelect: (id: KitchenToolId) => void;
}) {
  const ref = useRef<Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    let tx = position[0];
    let ty = active ? position[1] + 0.05 : position[1];
    let tz = position[2];
    let rx = 0;

    if (isAnimating && animType === "mix") {
      tx = Math.cos(t * 9) * 0.15;
      ty = 1.28;
      tz = 0.06 + Math.sin(t * 9) * 0.15;
      rx = 0.35;
    } else if (isAnimating && animType === "cook_stir") {
      tx = 1.32 + Math.cos(t * 8) * 0.14;
      ty = 1.24 + Math.sin(t * 16) * 0.03;
      tz = 0.14 + Math.sin(t * 8) * 0.12;
      rx = 0.38;
    } else if (isAnimating && animType === "garnish") {
      tx = 3.2 + Math.sin(t * 10) * 0.12;
      ty = 1.26 + Math.abs(Math.sin(t * 12)) * 0.06;
      tz = 0.12;
      rx = 0.4;
    }

    const s = Math.min(1, delta * 9);
    g.position.x += (tx - g.position.x) * s;
    g.position.y += (ty - g.position.y) * s;
    g.position.z += (tz - g.position.z) * s;
    g.rotation.x += (rx - g.rotation.x) * s;
  });

  return (
    <group
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      {id === "whisk" ? (
        <group>
          <mesh position={[0, 0.025, 0.1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.02, 0.24, 10]} />
            <meshStandardMaterial color="#cfd6da" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.04, -0.06]} scale={[0.9, 0.9, 1.4]} castShadow>
            <sphereGeometry args={[0.055, 10, 8]} />
            <meshStandardMaterial color="#b9c2c7" wireframe metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      ) : id === "wooden_spoon" ? (
        <group>
          <mesh position={[0, 0.022, 0.09]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.014, 0.28, 10]} />
            <meshStandardMaterial color="#b98b56" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.02, -0.08]} scale={[0.85, 0.35, 1.2]} castShadow>
            <sphereGeometry args={[0.06, 14, 10]} />
            <meshStandardMaterial color="#c4955e" roughness={0.72} />
          </mesh>
        </group>
      ) : id === "spatula" ? (
        <group>
          <mesh position={[0, 0.02, 0.09]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.24, 10]} />
            <meshStandardMaterial color="#2f2720" roughness={0.65} />
          </mesh>
          <RoundedBox args={[0.1, 0.012, 0.14]} radius={0.004} position={[0, 0.02, -0.08]} castShadow>
            <meshStandardMaterial color="#c84b31" roughness={0.45} />
          </RoundedBox>
        </group>
      ) : id === "tongs" ? (
        <group>
          {[-0.025, 0.025].map((x, i) => (
            <mesh key={i} position={[x, 0.022, 0]} rotation={[0, i === 0 ? -0.08 : 0.08, 0]} castShadow>
              <boxGeometry args={[0.014, 0.02, 0.32]} />
              <meshStandardMaterial color="#cfd5d9" metalness={0.88} roughness={0.22} />
            </mesh>
          ))}
        </group>
      ) : id === "ladle" ? (
        <group>
          <mesh position={[0, 0.04, 0.08]} rotation={[Math.PI / 2 - 0.15, 0, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.014, 0.32, 10]} />
            <meshStandardMaterial color="#cfd5d9" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.035, -0.1]} castShadow>
            <sphereGeometry args={[0.068, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color="#b9c0c4" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      ) : id === "measuring_spoon" ? (
        <group>
          {[0, 0.045, 0.09].map((z, i) => (
            <mesh key={i} position={[0, 0.02, z - 0.045]} rotation={[0, 0.25 * i, 0]} castShadow>
              <boxGeometry args={[0.032, 0.012, 0.18]} />
              <meshStandardMaterial color="#cfa04d" metalness={0.8} roughness={0.26} />
            </mesh>
          ))}
        </group>
      ) : (
        <group>
          {[-0.012, 0.012].map((x, i) => (
            <mesh key={i} position={[x, 0.02, 0]} rotation={[0, i === 0 ? -0.05 : 0.05, 0]} castShadow>
              <boxGeometry args={[0.008, 0.012, 0.28]} />
              <meshStandardMaterial color="#e0e4e8" metalness={0.92} roughness={0.14} />
            </mesh>
          ))}
        </group>
      )}
      <ToolHighlight active={active} hovered={hovered} radius={0.2} />
    </group>
  );
}

/**
 * Interactive Glass Measuring Cup
 */
export function MeasuringCupTool({
  position,
  active,
  onSelect,
}: {
  position: [number, number, number];
  active: boolean;
  onSelect: (id: KitchenToolId) => void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect("measuring_cup");
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.105, 0.09, 0.2, 22]} />
        <meshStandardMaterial color="#d8eef2" transparent opacity={0.55} roughness={0.12} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.088, 0.088, 0.016, 20]} />
        <meshStandardMaterial color="#b4cfd4" roughness={0.2} />
      </mesh>
      {/* Measurement tick rings */}
      {[0.07, 0.12, 0.17].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.097 + i * 0.003, 0.0035, 6, 20]} />
          <meshBasicMaterial color="#c84b31" />
        </mesh>
      ))}
      <mesh position={[0.125, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.06, 0.012, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#d8eef2" transparent opacity={0.75} roughness={0.15} />
      </mesh>
      <ToolHighlight active={active} hovered={hovered} radius={0.17} />
    </group>
  );
}
