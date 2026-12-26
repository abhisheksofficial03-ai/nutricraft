"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import type { Group, Mesh } from "three";
import { getIngredientDef, type KitchenIngredientDef } from "@/lib/kitchen/catalog";
import type { KitchenItem } from "@/lib/kitchen/engine";

function activeColor(def: KitchenIngredientDef, item: KitchenItem): string {
  if (item.cookState === "seared" || item.cookState === "cooked") {
    return def.cookedColor;
  }
  return def.primaryColor;
}

/**
 * Renders unmistakable visual state transformations when an ingredient is prepared:
 * sliced (fanned medallions), diced (tidy cubes), chopped (rough mound),
 * halved/quartered (split wedges revealing inner flesh), minced (fine scatter), trimmed.
 */
function PreppedGeometry({
  def,
  item,
  color,
}: {
  def: KitchenIngredientDef;
  item: KitchenItem;
  color: string;
}) {
  const inner = item.cookState === "cooked" || item.cookState === "seared" ? def.cookedColor : def.innerColor;

  if (item.prepState === "sliced") {
    return (
      <group>
        {[-0.12, -0.06, 0, 0.06, 0.12].map((x, idx) => (
          <mesh
            key={idx}
            position={[x, 0.032 + idx * 0.004, idx * 0.01 - 0.02]}
            rotation={[Math.PI / 2 - 0.25, 0, 0.15]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.095, 0.095, 0.026, 18]} />
            <meshStandardMaterial color={idx % 2 === 0 ? inner : color} roughness={def.roughness} />
          </mesh>
        ))}
      </group>
    );
  }

  if (item.prepState === "diced") {
    const offsets: readonly [number, number, number][] = [
      [-0.08, 0.04, -0.06],
      [0.01, 0.04, -0.07],
      [0.09, 0.04, -0.05],
      [-0.07, 0.04, 0.04],
      [0.02, 0.04, 0.04],
      [0.1, 0.04, 0.05],
      [-0.02, 0.105, -0.01],
      [0.05, 0.105, -0.02],
    ];
    return (
      <group>
        {offsets.map((pos, idx) => (
          <RoundedBox
            key={idx}
            args={[0.068, 0.064, 0.068]}
            radius={0.01}
            position={pos}
            rotation={[0, idx * 0.35, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color={idx % 3 === 0 ? inner : color} roughness={def.roughness} />
          </RoundedBox>
        ))}
      </group>
    );
  }

  if (item.prepState === "chopped" || item.prepState === "minced") {
    const isFine = item.prepState === "minced";
    const size = isFine ? 0.036 : 0.062;
    const count = isFine ? 14 : 9;
    return (
      <group>
        {Array.from({ length: count }).map((_, idx) => {
          const angle = (idx / count) * Math.PI * 2;
          const r = idx % 3 === 0 ? 0.04 : isFine ? 0.11 : 0.09;
          const y = idx >= count - 3 ? size * 1.15 : size * 0.55;
          return (
            <mesh
              key={idx}
              position={[Math.cos(angle) * r, y, Math.sin(angle) * r]}
              rotation={[idx * 0.4, idx * 0.9, idx * 0.25]}
              castShadow
              receiveShadow
            >
              <dodecahedronGeometry args={[size, 0]} />
              <meshStandardMaterial color={idx % 2 === 0 ? color : inner} roughness={def.roughness} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (item.prepState === "halved") {
    return (
      <group>
        {[-0.085, 0.085].map((x, idx) => (
          <group key={idx} position={[x, 0.055, 0]} rotation={[0, idx === 0 ? 0.25 : -0.25, 0]}>
            <mesh castShadow receiveShadow rotation={[Math.PI, 0, 0]}>
              <sphereGeometry args={[0.095, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={color} roughness={def.roughness} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
              <circleGeometry args={[0.093, 16]} />
              <meshStandardMaterial color={inner} roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (item.prepState === "quartered") {
    return (
      <group>
        {[0, 1, 2, 3].map((idx) => {
          const angle = (idx * Math.PI) / 2 + 0.3;
          return (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.09, 0.05, Math.sin(angle) * 0.09]}
              rotation={[0, -angle, 0.25]}
              castShadow
              receiveShadow
            >
              <coneGeometry args={[0.075, 0.11, 5]} />
              <meshStandardMaterial color={idx % 2 === 0 ? inner : color} roughness={def.roughness} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (item.prepState === "trimmed") {
    return (
      <group>
        <RoundedBox args={[0.24, 0.09, 0.18]} radius={0.035} position={[0, 0.05, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={color} roughness={def.roughness} />
        </RoundedBox>
        <mesh position={[0, 0.097, 0]}>
          <boxGeometry args={[0.18, 0.01, 0.12]} />
          <meshStandardMaterial color={inner} roughness={0.5} />
        </mesh>
      </group>
    );
  }

  return null;
}

function WholeArchetypeMesh({
  def,
  item,
  color,
}: {
  def: KitchenIngredientDef;
  item: KitchenItem;
  color: string;
}) {
  const inner = def.innerColor;
  const seared = item.cookState === "seared";

  switch (def.visual) {
    case "salmon":
      return (
        <group>
          <RoundedBox args={[0.38, 0.095, 0.21]} radius={0.035} position={[0, 0.05, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={color} roughness={0.4} />
          </RoundedBox>
          {/* Characteristic salmon marble lines / grill marks */}
          {[-0.1, -0.02, 0.06].map((x, idx) => (
            <mesh key={idx} position={[x, 0.099, 0]} rotation={[0, 0.35, 0]}>
              <boxGeometry args={[0.018, 0.008, 0.19]} />
              <meshStandardMaterial color={seared ? "#4f2718" : "#f9d6cb"} roughness={0.5} />
            </mesh>
          ))}
        </group>
      );

    case "chicken":
      return (
        <group>
          <RoundedBox args={[0.31, 0.125, 0.21]} radius={0.055} position={[0, 0.065, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={color} roughness={0.56} />
          </RoundedBox>
          {[-0.08, 0, 0.08].map((x, i) => (
            <mesh key={i} position={[x, 0.129, 0]} rotation={[0, 0.4, 0]}>
              <boxGeometry args={[0.014, 0.006, 0.17]} />
              <meshStandardMaterial color={seared ? "#4a2b17" : "#a96e43"} roughness={0.7} />
            </mesh>
          ))}
        </group>
      );

    case "egg":
      return (
        <group>
          <mesh position={[-0.06, 0.085, 0]} scale={[0.8, 1.08, 0.8]} castShadow receiveShadow>
            <sphereGeometry args={[0.088, 20, 16]} />
            <meshStandardMaterial color={color} roughness={0.34} />
          </mesh>
          <mesh position={[0.07, 0.075, 0.03]} scale={[0.8, 1.06, 0.8]} castShadow receiveShadow>
            <sphereGeometry args={[0.082, 18, 14]} />
            <meshStandardMaterial color={color} roughness={0.34} />
          </mesh>
        </group>
      );

    case "tomato":
      return (
        <group>
          {([
            [-0.065, 0.062, 0.03],
            [0.065, 0.06, -0.02],
            [0.0, 0.065, -0.08],
          ] as const).map((pos, i) => (
            <group key={i} position={pos}>
              <mesh castShadow receiveShadow>
                <sphereGeometry args={[0.064, 18, 14]} />
                <meshStandardMaterial color={color} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.062, 0]}>
                <cylinderGeometry args={[0.008, 0.024, 0.02, 5]} />
                <meshStandardMaterial color="#3c7a38" roughness={0.7} />
              </mesh>
            </group>
          ))}
        </group>
      );

    case "onion":
      return (
        <group>
          <mesh position={[0, 0.1, 0]} scale={[1.05, 0.9, 1.05]} castShadow receiveShadow>
            <sphereGeometry args={[0.115, 20, 16]} />
            <meshStandardMaterial color={color} roughness={0.44} />
          </mesh>
          <mesh position={[0, 0.21, 0]} castShadow>
            <coneGeometry args={[0.03, 0.06, 8]} />
            <meshStandardMaterial color="#5e3245" roughness={0.75} />
          </mesh>
        </group>
      );

    case "cucumber":
      return (
        <group rotation={[0, 0.35, Math.PI / 2]}>
          <mesh position={[0.065, 0, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.056, 0.24, 8, 16]} />
            <meshStandardMaterial color={color} roughness={0.42} />
          </mesh>
        </group>
      );

    case "carrot":
      return (
        <group rotation={[0, 0.3, Math.PI / 2 - 0.08]}>
          <mesh position={[0.05, 0, 0]} castShadow receiveShadow>
            <coneGeometry args={[0.058, 0.32, 14]} />
            <meshStandardMaterial color={color} roughness={0.55} />
          </mesh>
          <mesh position={[0.05, -0.175, 0]} castShadow>
            <coneGeometry args={[0.04, 0.09, 8]} />
            <meshStandardMaterial color="#3c7a40" roughness={0.72} />
          </mesh>
        </group>
      );

    case "sweet_potato":
      return (
        <mesh position={[0, 0.08, 0]} rotation={[0, 0.25, Math.PI / 2]} scale={[0.78, 1.25, 0.9]} castShadow receiveShadow>
          <capsuleGeometry args={[0.082, 0.14, 10, 16]} />
          <meshStandardMaterial color={color} roughness={0.76} />
        </mesh>
      );

    case "broccoli":
      return (
        <group>
          <mesh position={[0, 0.09, 0]} rotation={[0.15, 0, 0.2]} castShadow>
            <cylinderGeometry args={[0.025, 0.036, 0.2, 10]} />
            <meshStandardMaterial color="#5c9b52" roughness={0.7} />
          </mesh>
          {([
            [0.02, 0.19, 0],
            [-0.05, 0.17, 0.04],
            [0.07, 0.16, -0.04],
          ] as const).map((pos, i) => (
            <mesh key={i} position={pos} castShadow>
              <dodecahedronGeometry args={[0.068, 1]} />
              <meshStandardMaterial color={color} roughness={0.78} />
            </mesh>
          ))}
        </group>
      );

    case "spinach":
    case "generic_leaf":
      return (
        <group>
          {([
            [-0.065, 0.045, 0.02, 0.25],
            [0.065, 0.052, -0.03, -0.4],
            [0, 0.068, 0.045, 0.15],
            [-0.02, 0.06, -0.06, 0.85],
          ] as const).map(([x, y, z, ry], i) => (
            <mesh key={i} position={[x, y, z]} rotation={[0.25, ry, 0.15]} scale={[1.2, 0.28, 0.88]} castShadow>
              <sphereGeometry args={[0.09, 12, 8]} />
              <meshStandardMaterial color={i % 2 === 0 ? color : "#4d9957"} roughness={0.62} />
            </mesh>
          ))}
        </group>
      );

    case "avocado":
      return (
        <group>
          <mesh position={[0, 0.085, 0]} scale={[0.92, 0.82, 1.25]} castShadow receiveShadow>
            <sphereGeometry args={[0.11, 18, 14]} />
            <meshStandardMaterial color={color} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.16, 0.03]} scale={[0.8, 0.22, 0.8]}>
            <sphereGeometry args={[0.055, 14, 10]} />
            <meshStandardMaterial color="#6e4b2c" roughness={0.55} />
          </mesh>
        </group>
      );

    case "banana":
      return (
        <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0.4]} castShadow receiveShadow>
          <torusGeometry args={[0.14, 0.036, 12, 20, Math.PI * 0.78]} />
          <meshStandardMaterial color={color} roughness={0.54} />
        </mesh>
      );

    case "berries":
      return (
        <group>
          {([
            [-0.06, 0.048, 0.035, "#6a395b"],
            [0.055, 0.048, 0.02, "#b5354e"],
            [0, 0.05, -0.055, "#36466d"],
            [0.02, 0.1, 0.01, "#b5354e"],
            [-0.03, 0.095, -0.02, "#36466d"],
            [-0.01, 0.048, 0.075, "#4c2f63"],
          ] as const).map(([x, y, z, col], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <sphereGeometry args={[0.046, 16, 12]} />
              <meshStandardMaterial color={col} roughness={0.28} metalness={0.05} />
            </mesh>
          ))}
        </group>
      );

    case "oil_bottle":
      return (
        <group>
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.068, 0.082, 0.28, 20]} />
            <meshStandardMaterial color={color} roughness={0.16} metalness={0.1} transparent opacity={0.93} />
          </mesh>
          {/* Artisan cream label band */}
          <mesh position={[0, 0.13, 0]}>
            <cylinderGeometry args={[0.078, 0.081, 0.11, 20, 1, true]} />
            <meshStandardMaterial color="#f5efe4" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.31, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.042, 0.09, 16]} />
            <meshStandardMaterial color="#3c4f30" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.026, 0.04, 12]} />
            <meshStandardMaterial color="#cfa04d" metalness={0.78} roughness={0.24} />
          </mesh>
        </group>
      );

    case "milk_bottle":
    case "generic_liquid":
      return (
        <group>
          <mesh position={[0, 0.145, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.072, 0.086, 0.29, 18]} />
            <meshStandardMaterial color={color} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.32, 0]} castShadow>
            <cylinderGeometry args={[0.036, 0.055, 0.08, 16]} />
            <meshStandardMaterial color="#f5efe6" roughness={0.26} />
          </mesh>
          <mesh position={[0, 0.365, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.028, 16]} />
            <meshStandardMaterial color="#4c6f8e" roughness={0.45} />
          </mesh>
        </group>
      );

    case "spice_jar":
      return (
        <group>
          <mesh position={[0, 0.095, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.072, 0.072, 0.19, 18]} />
            <meshStandardMaterial color={color} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.095, 0]}>
            <cylinderGeometry args={[0.074, 0.074, 0.07, 18, 1, true]} />
            <meshStandardMaterial color="#f6efe3" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.205, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.068, 0.038, 18]} />
            <meshStandardMaterial color="#b9935a" metalness={0.72} roughness={0.26} />
          </mesh>
        </group>
      );

    case "yogurt":
      return (
        <group>
          <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.125, 0.095, 0.16, 20]} />
            <meshStandardMaterial color="#e6dfd3" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.155, 0]} scale={[1, 0.35, 1]}>
            <sphereGeometry args={[0.115, 18, 10]} />
            <meshStandardMaterial color={color} roughness={0.28} />
          </mesh>
        </group>
      );

    case "tortilla":
      return (
        <group>
          {[0, 0.024].map((y, i) => (
            <mesh key={i} position={[0, 0.018 + y, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.165, 0.165, 0.02, 24]} />
              <meshStandardMaterial color={color} roughness={0.8} />
            </mesh>
          ))}
        </group>
      );

    case "bread":
      return (
        <group>
          <RoundedBox args={[0.28, 0.075, 0.22]} radius={0.028} position={[0, 0.04, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={color} roughness={0.84} />
          </RoundedBox>
          <RoundedBox args={[0.23, 0.055, 0.17]} radius={0.018} position={[0, 0.058, 0]} castShadow>
            <meshStandardMaterial color={inner} roughness={0.88} />
          </RoundedBox>
        </group>
      );

    case "feta":
    case "generic_cube":
      return (
        <RoundedBox args={[0.21, 0.13, 0.18]} radius={0.02} position={[0, 0.068, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={color} roughness={def.roughness} />
        </RoundedBox>
      );

    case "quinoa":
    case "rice":
    case "oats":
    case "chickpeas":
      return (
        <group>
          <mesh position={[0, 0.045, 0]} scale={[1.2, 0.52, 1.2]} castShadow receiveShadow>
            <sphereGeometry args={[0.13, 18, 12]} />
            <meshStandardMaterial color={color} roughness={0.86} />
          </mesh>
          {[[-0.06, 0.095, 0.02], [0.05, 0.095, -0.02], [0, 0.105, 0.04]].map((p, i) => (
            <mesh key={i} position={p as [number, number, number]}>
              <sphereGeometry args={[def.visual === "chickpeas" ? 0.032 : 0.02, 8, 8]} />
              <meshStandardMaterial color={inner} roughness={0.82} />
            </mesh>
          ))}
        </group>
      );

    default:
      if (def.key.includes("lemon") || def.key.includes("lime") || def.key.includes("citrus")) {
        return (
          <group rotation={[0, 0.3, Math.PI / 2]}>
            <mesh position={[0.06, 0, 0]} scale={[0.92, 1.24, 0.92]} castShadow receiveShadow>
              <sphereGeometry args={[0.078, 20, 14]} />
              <meshStandardMaterial color={color} roughness={0.38} />
            </mesh>
            <mesh position={[0.06, 0.098, 0]}>
              <coneGeometry args={[0.022, 0.032, 10]} />
              <meshStandardMaterial color={color} roughness={0.42} />
            </mesh>
            <mesh position={[0.06, -0.098, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.02, 0.028, 10]} />
              <meshStandardMaterial color={color} roughness={0.42} />
            </mesh>
          </group>
        );
      }
      return (
        <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.105, 18, 14]} />
          <meshStandardMaterial color={color} roughness={def.roughness} />
        </mesh>
      );
  }
}

export function KitchenIngredientObject({
  item,
  position,
  isSelected,
  isHeld,
  isCuttingActive,
  onSelect,
}: {
  item: KitchenItem;
  position: [number, number, number];
  isSelected: boolean;
  isHeld: boolean;
  isCuttingActive: boolean;
  onSelect: (uid: string) => void;
}) {
  const groupRef = useRef<Group>(null);
  const ringRef = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const def = useMemo(() => getIngredientDef(item.ingredient), [item.ingredient]);
  const color = activeColor(def, item);

  const qtyScale = useMemo(() => {
    const qty = Math.max(0.25, item.quantity);
    if (item.unit === "kg" || item.unit === "l") return 1.2;
    if (item.unit === "cup") return 1.12;
    if (item.unit === "g" || item.unit === "ml") {
      return Math.min(1.22, Math.max(0.8, 0.78 + qty / 320));
    }
    return Math.min(1.18, Math.max(0.82, 0.8 + qty * 0.08));
  }, [item.quantity, item.unit]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const lift = isHeld
      ? 0.34 + Math.sin(t * 4) * 0.04
      : isCuttingActive
      ? Math.abs(Math.sin(t * 18)) * 0.035
      : item.cookState === "cooking"
      ? Math.abs(Math.sin(t * 11 + item.slotIndex)) * 0.018
      : hovered || isSelected
      ? 0.045 + Math.sin(t * 3.2) * 0.018
      : 0;

    const targetX = position[0] + item.offsetX;
    const targetY = position[1] + lift;
    const targetZ = position[2] + item.offsetZ;
    const lerpSpeed = Math.min(1, delta * 9);

    g.position.x += (targetX - g.position.x) * lerpSpeed;
    g.position.y += (targetY - g.position.y) * lerpSpeed;
    g.position.z += (targetZ - g.position.z) * lerpSpeed;
    g.rotation.y += (item.rotationY - g.rotation.y) * lerpSpeed;

    const baseScale = qtyScale * def.scale * (hovered ? 1.07 : isSelected ? 1.09 : 1);
    const nextScale = g.scale.x + (baseScale - g.scale.x) * lerpSpeed;
    g.scale.setScalar(nextScale);

    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 1.1;
    }
  });

  const showPrepped =
    item.prepState !== "whole" &&
    item.prepState !== "measured" &&
    item.prepState !== "poured" &&
    !def.canPour;

  return (
    <group
      ref={groupRef}
      position={[position[0] + item.offsetX, position[1], position[2] + item.offsetZ]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(item.uid);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      {showPrepped ? (
        <PreppedGeometry def={def} item={item} color={color} />
      ) : (
        <WholeArchetypeMesh def={def} item={item} color={color} />
      )}

      {/* Subtle golden glow ring for cooking or selection/hover feedback */}
      {isSelected || hovered || isHeld || item.cookState === "cooking" ? (
        <mesh ref={ringRef} position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.18, 0.22, 28]} />
          <meshBasicMaterial
            color={
              isHeld
                ? "#2a6041"
                : item.cookState === "cooking"
                ? "#e47154"
                : isSelected
                ? "#c84b31"
                : "#d48c20"
            }
            transparent
            opacity={0.88}
          />
        </mesh>
      ) : null}

      {/* Cooked / Seared indicator dot above mesh */}
      {item.cookState === "cooked" || item.cookState === "seared" ? (
        <mesh position={[0, 0.22, 0]}>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshBasicMaterial color={item.cookState === "seared" ? "#e47154" : "#68b888"} />
        </mesh>
      ) : null}
    </group>
  );
}
