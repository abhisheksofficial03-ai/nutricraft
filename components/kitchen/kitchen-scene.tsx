"use client";

import { ContactShadows, OrbitControls, RoundedBox } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import type { Group, Mesh } from "three";
import type { IngredientDTO, MeasurementUnit } from "@/types/domain";

export interface SelectedKitchenIngredient {
  uid: string;
  ingredient: IngredientDTO;
  quantity: number;
  unit: MeasurementUnit;
}

interface PlacementSlot {
  position: [number, number, number];
  station: "board" | "bowl" | "pan" | "counter";
}

const SLOTS: readonly PlacementSlot[] = [
  { position: [-1.45, 0.99, 0.25], station: "board" },
  { position: [-1.0, 0.99, -0.15], station: "board" },
  { position: [-1.85, 0.99, -0.18], station: "board" },
  { position: [-0.15, 1.07, 0.05], station: "bowl" },
  { position: [0.18, 1.09, -0.12], station: "bowl" },
  { position: [0.02, 1.11, 0.2], station: "bowl" },
  { position: [1.35, 1.03, -0.05], station: "pan" },
  { position: [1.62, 1.04, 0.14], station: "pan" },
  { position: [1.18, 1.04, 0.18], station: "pan" },
  { position: [-0.72, 0.94, 0.55], station: "counter" },
  { position: [0.78, 0.94, 0.56], station: "counter" },
  { position: [-1.95, 0.94, 0.52], station: "counter" },
];

function ProceduralIngredientMesh({
  item,
  slot,
  isSelected,
  onSelect,
}: {
  item: SelectedKitchenIngredient;
  slot: PlacementSlot;
  isSelected: boolean;
  onSelect: (uid: string) => void;
}) {
  const groupRef = useRef<Group>(null);
  const ringRef = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const scaleFactor = useMemo(() => {
    const qty = Math.max(1, item.quantity);
    if (item.unit === "kg" || item.unit === "l") return 1.28;
    if (item.unit === "cup") return 1.18;
    if (item.unit === "g" || item.unit === "ml") {
      return Math.min(1.28, Math.max(0.78, 0.72 + qty / 260));
    }
    return Math.min(1.25, Math.max(0.82, 0.8 + qty * 0.1));
  }, [item.quantity, item.unit]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const bob = isSelected || hovered ? Math.sin(state.clock.elapsedTime * 3.2) * 0.035 + 0.06 : 0;
    const targetY = slot.position[1] + bob;
    g.position.y += (targetY - g.position.y) * Math.min(1, delta * 9);
    const targetScale = scaleFactor * (hovered ? 1.09 : isSelected ? 1.12 : 1);
    const next = g.scale.x + (targetScale - g.scale.x) * Math.min(1, delta * 9);
    g.scale.setScalar(next);
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.9;
    }
  });

  const color = item.ingredient.colorHex || "#68b888";
  const key = item.ingredient.iconKey || item.ingredient.category;

  return (
    <group
      ref={groupRef}
      position={slot.position}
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
      {/* Shape tailored to ingredient category */}
      {key === "fish" ? (
        <RoundedBox args={[0.38, 0.1, 0.22]} radius={0.04} castShadow receiveShadow>
          <meshStandardMaterial color={color} roughness={0.42} />
        </RoundedBox>
      ) : key === "protein" ? (
        <RoundedBox args={[0.3, 0.14, 0.22]} radius={0.055} castShadow receiveShadow>
          <meshStandardMaterial color={color} roughness={0.55} />
        </RoundedBox>
      ) : key === "oil" || key === "liquid" ? (
        <group>
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.08, 0.1, 0.32, 20]} />
            <meshStandardMaterial color={color} roughness={0.2} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.05, 0.1, 16]} />
            <meshStandardMaterial color="#8c6239" roughness={0.6} />
          </mesh>
        </group>
      ) : key === "spice" ? (
        <group>
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.085, 0.2, 16]} />
            <meshStandardMaterial color={color} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.075, 0.04, 16]} />
            <meshStandardMaterial color="#b9935a" metalness={0.55} roughness={0.3} />
          </mesh>
        </group>
      ) : key === "bread" ? (
        <RoundedBox args={[0.32, 0.08, 0.28]} radius={0.025} castShadow receiveShadow>
          <meshStandardMaterial color={color} roughness={0.78} />
        </RoundedBox>
      ) : key === "egg" ? (
        <mesh position={[0, 0.09, 0]} scale={[0.82, 1.08, 0.82]} castShadow receiveShadow>
          <sphereGeometry args={[0.11, 20, 16]} />
          <meshStandardMaterial color={color} roughness={0.38} />
        </mesh>
      ) : key === "leaf" ? (
        <group>
          <mesh position={[-0.06, 0.07, 0.02]} rotation={[0.3, 0.4, 0.2]} castShadow>
            <sphereGeometry args={[0.11, 14, 10]} />
            <meshStandardMaterial color={color} roughness={0.68} />
          </mesh>
          <mesh position={[0.06, 0.08, -0.04]} rotation={[-0.2, -0.5, -0.2]} castShadow>
            <sphereGeometry args={[0.1, 14, 10]} />
            <meshStandardMaterial color={color} roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.12, 0.04]} castShadow>
            <sphereGeometry args={[0.09, 14, 10]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
        </group>
      ) : key === "grain" || key === "legume" ? (
        <mesh position={[0, 0.05, 0]} scale={[1.15, 0.65, 1.15]} castShadow receiveShadow>
          <sphereGeometry args={[0.16, 18, 12]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
      ) : key === "berry" ? (
        <group>
          {([
            [-0.07, 0.06, 0.04],
            [0.06, 0.06, 0.02],
            [0, 0.07, -0.07],
            [0.02, 0.13, 0.01],
          ] as const).map((pos, idx) => (
            <mesh key={idx} position={pos} castShadow>
              <sphereGeometry args={[0.068, 14, 12]} />
              <meshStandardMaterial color={color} roughness={0.35} />
            </mesh>
          ))}
        </group>
      ) : key === "cube" ? (
        <RoundedBox args={[0.2, 0.16, 0.2]} radius={0.025} castShadow receiveShadow>
          <meshStandardMaterial color={color} roughness={0.65} />
        </RoundedBox>
      ) : (
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.12, 20, 16]} />
          <meshStandardMaterial color={color} roughness={0.42} />
        </mesh>
      )}

      {/* Selection highlight halo */}
      {isSelected || hovered ? (
        <mesh ref={ringRef} position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.22, 0.26, 28]} />
          <meshBasicMaterial color={isSelected ? "#c84b31" : "#d48c20"} transparent opacity={0.9} />
        </mesh>
      ) : null}
    </group>
  );
}

function KitchenEnvironment({
  items,
  selectedUid,
  onSelect,
  hasPanItems,
  isDark,
}: {
  items: SelectedKitchenIngredient[];
  selectedUid: string | null;
  onSelect: (uid: string) => void;
  hasPanItems: boolean;
  isDark: boolean;
}) {
  const wallColor = isDark ? "#231e19" : "#f3ece1";
  const backsplashColor = isDark ? "#2d2a24" : "#e5dfd3";
  const floorColor = isDark ? "#1a1511" : "#cbb496";
  const cabinetColor = isDark ? "#3b2c20" : "#b8895a";
  const counterColor = isDark ? "#38322c" : "#f4eee4";

  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 16]} />
        <meshStandardMaterial color={floorColor} roughness={0.78} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, 2.8, -2.2]} receiveShadow>
        <boxGeometry args={[16, 5.6, 0.25]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>

      {/* Backsplash band */}
      <mesh position={[0, 1.55, -2.05]} receiveShadow>
        <boxGeometry args={[10.5, 1.4, 0.08]} />
        <meshStandardMaterial color={backsplashColor} roughness={0.62} />
      </mesh>

      {/* Floating oak wall shelf */}
      <RoundedBox args={[5.8, 0.1, 0.48]} position={[0, 2.35, -1.85]} radius={0.02} castShadow receiveShadow>
        <meshStandardMaterial color={cabinetColor} roughness={0.65} />
      </RoundedBox>

      {/* Decorative jars and herb pots on shelf */}
      <group position={[-1.9, 2.4, -1.85]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.1, 0.32, 16]} />
          <meshStandardMaterial color="#b86b49" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.38, 0]} castShadow>
          <sphereGeometry args={[0.17, 14, 12]} />
          <meshStandardMaterial color="#3c7a49" roughness={0.7} />
        </mesh>
      </group>
      <group position={[1.85, 2.4, -1.85]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.4, 16]} />
          <meshStandardMaterial color="#e8decb" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.43, 0]}>
          <cylinderGeometry args={[0.095, 0.095, 0.06, 16]} />
          <meshStandardMaterial color="#8f6840" roughness={0.6} />
        </mesh>
      </group>
      <group position={[0.45, 2.4, -1.85]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.32, 16]} />
          <meshStandardMaterial color="#d48c20" roughness={0.35} />
        </mesh>
      </group>
      <group position={[-0.45, 2.4, -1.85]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 0.28, 16]} />
          <meshStandardMaterial color="#c84b31" roughness={0.4} />
        </mesh>
      </group>

      {/* Main Kitchen Island Base */}
      <RoundedBox args={[5.4, 0.84, 2.1]} position={[0, 0.42, 0]} radius={0.03} castShadow receiveShadow>
        <meshStandardMaterial color={cabinetColor} roughness={0.68} />
      </RoundedBox>

      {/* Cabinet front panel lines & brass pulls */}
      {[-1.7, 0, 1.7].map((x) => (
        <group key={x} position={[x, 0.42, 1.06]}>
          <mesh>
            <boxGeometry args={[1.55, 0.68, 0.03]} />
            <meshStandardMaterial color={isDark ? "#4a3728" : "#c7996a"} roughness={0.64} />
          </mesh>
          <mesh position={[0, 0.2, 0.03]}>
            <boxGeometry args={[0.42, 0.03, 0.035]} />
            <meshStandardMaterial color="#cfa04d" metalness={0.75} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Honed Limestone Countertop */}
      <RoundedBox args={[5.75, 0.12, 2.4]} position={[0, 0.89, 0]} radius={0.03} castShadow receiveShadow>
        <meshStandardMaterial color={counterColor} roughness={0.48} />
      </RoundedBox>

      {/* STATION 1: Walnut Chopping Board */}
      <group position={[-1.45, 0.96, 0.05]}>
        <RoundedBox args={[1.45, 0.05, 1.0]} radius={0.015} castShadow receiveShadow>
          <meshStandardMaterial color="#6e472b" roughness={0.72} />
        </RoundedBox>
        {/* Chef's knife silhouette resting on top edge */}
        <group position={[-0.25, 0.04, -0.34]} rotation={[0, 0.08, 0]}>
          <mesh position={[0.25, 0, 0]} castShadow>
            <boxGeometry args={[0.46, 0.012, 0.07]} />
            <meshStandardMaterial color="#d2d5d8" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[-0.1, 0.005, 0]} castShadow>
            <boxGeometry args={[0.26, 0.025, 0.04]} />
            <meshStandardMaterial color="#2b211a" roughness={0.75} />
          </mesh>
        </group>
      </group>

      {/* STATION 2: Ceramic Prep Bowl */}
      <group position={[0, 0.95, 0.02]}>
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.48, 0.34, 0.22, 32]} />
          <meshStandardMaterial color={isDark ? "#ede5d8" : "#f7f1e6"} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.19, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.42, 32]} />
          <meshStandardMaterial color={isDark ? "#2d2620" : "#e3d9c9"} roughness={0.8} />
        </mesh>
      </group>

      {/* STATION 3: Induction Burner & Cast-Iron Skillet */}
      <group position={[1.45, 0.955, 0.05]}>
        <RoundedBox args={[1.35, 0.025, 1.1]} radius={0.01} receiveShadow>
          <meshStandardMaterial color="#1f1e1d" roughness={0.25} metalness={0.3} />
        </RoundedBox>
        {/* Burner glow ring */}
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.28, 0.34, 32]} />
          <meshBasicMaterial
            color={hasPanItems ? "#e47154" : "#4f4a45"}
            transparent
            opacity={hasPanItems ? 0.85 : 0.45}
          />
        </mesh>
        {/* Cast-iron skillet */}
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.44, 0.4, 0.11, 28]} />
          <meshStandardMaterial color="#2a2826" roughness={0.55} metalness={0.65} />
        </mesh>
        {/* Skillet handle */}
        <mesh position={[0.62, 0.09, 0]} rotation={[0, 0, 0.15]} castShadow>
          <boxGeometry args={[0.46, 0.035, 0.09]} />
          <meshStandardMaterial color="#2a2826" roughness={0.55} metalness={0.65} />
        </mesh>
      </group>

      {/* Pendant lighting fixtures overhead */}
      {[-1.4, 0, 1.4].map((x) => (
        <group key={x} position={[x, 3.2, 0]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.9, 8]} />
            <meshStandardMaterial color="#2e2925" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh>
            <coneGeometry args={[0.22, 0.22, 24, 1, true]} />
            <meshStandardMaterial color="#b98f46" metalness={0.7} roughness={0.3} side={2} />
          </mesh>
          <mesh position={[0, -0.05, 0]}>
            <sphereGeometry args={[0.075, 16, 12]} />
            <meshStandardMaterial emissive="#ffdf9e" emissiveIntensity={1.6} color="#fff6e0" />
          </mesh>
        </group>
      ))}

      {/* Active Ingredient Meshes placed onto stations */}
      {items.map((item, idx) => {
        const slot = SLOTS[idx % SLOTS.length]!;
        const jitterX = idx >= SLOTS.length ? ((idx % 3) - 1) * 0.18 : 0;
        const jitterY = idx >= SLOTS.length ? 0.16 : 0;
        const adjustedSlot: PlacementSlot = {
          ...slot,
          position: [slot.position[0] + jitterX, slot.position[1] + jitterY, slot.position[2]],
        };
        return (
          <ProceduralIngredientMesh
            key={item.uid}
            item={item}
            slot={adjustedSlot}
            isSelected={selectedUid === item.uid}
            onSelect={onSelect}
          />
        );
      })}
    </group>
  );
}

export function KitchenScene({
  items,
  selectedUid,
  onSelect,
  isDark,
}: {
  items: SelectedKitchenIngredient[];
  selectedUid: string | null;
  onSelect: (uid: string | null) => void;
  isDark: boolean;
}) {
  const hasPanItems = items.length >= 7;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[1.75rem] bg-surface-muted">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.3, 3.0, 5.1], fov: 40 }}
        onPointerMissed={() => onSelect(null)}
      >
        <color attach="background" args={[isDark ? "#1a1511" : "#f4ece0"]} />
        <fog attach="fog" args={[isDark ? "#1a1511" : "#f4ece0", 9, 19]} />

        <ambientLight intensity={isDark ? 0.78 : 0.85} />
        <directionalLight
          position={[4.5, 6.5, 4.2]}
          intensity={isDark ? 1.55 : 1.6}
          color={isDark ? "#ffe4c4" : "#fff7ea"}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-4.5}
          shadow-camera-right={4.5}
          shadow-camera-top={4.5}
          shadow-camera-bottom={-4.5}
        />
        <pointLight
          position={[-2.0, 3.0, 1.8]}
          intensity={isDark ? 1.8 : 0.9}
          color="#ffe6bf"
        />
        <pointLight
          position={[1.8, 2.5, 1.5]}
          intensity={hasPanItems ? 2.0 : 1.3}
          color="#ffcf9e"
        />

        <KitchenEnvironment
          items={items}
          selectedUid={selectedUid}
          onSelect={(uid) => onSelect(uid)}
          hasPanItems={hasPanItems}
          isDark={isDark}
        />

        <ContactShadows
          position={[0, 0.01, 0]}
          opacity={isDark ? 0.5 : 0.28}
          scale={12}
          blur={2.2}
          far={4}
        />

        <OrbitControls
          makeDefault
          target={[0, 1.05, 0]}
          enablePan={false}
          minDistance={3.0}
          maxDistance={8.5}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI / 2 - 0.12}
        />
      </Canvas>
    </div>
  );
}
