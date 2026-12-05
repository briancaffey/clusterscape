"use client";

// The space the islands float in: background + fog, a neon floor grid far
// below (sense of scale and altitude), drifting dust, stars at night, and
// faint subnet arcs on the floor naming each network neighbourhood.

import { Grid, Sparkles, Stars, Text } from "@react-three/drei";
import { useStore } from "@/state/store";
import { PALETTES } from "../palette";

const FLOOR = -16;

export function Atmosphere() {
  const theme = useStore((s) => s.theme);
  const layout = useStore((s) => s.layout);
  const pal = PALETTES[theme];
  const night = theme === "night";
  const ext = layout?.extent ?? 60;

  return (
    <>
      <color attach="background" args={[pal.bg]} />
      <fogExp2 attach="fog" args={[pal.bg, pal.fogDensity]} />
      {pal.stars && <Stars radius={320} depth={80} count={3200} factor={3.2} saturation={0.2} fade speed={0.3} />}

      <Grid
        position={[0, FLOOR, 0]}
        infiniteGrid
        cellSize={2}
        sectionSize={16}
        cellThickness={0.5}
        sectionThickness={1.1}
        cellColor={night ? "#12304a" : "#b4c6dd"}
        sectionColor={night ? "#1f6fa8" : "#7f9cc4"}
        fadeDistance={ext * 4.2}
        fadeStrength={2.2}
      />

      <Sparkles count={night ? 260 : 120} scale={[ext * 3, 30, ext * 3]} position={[0, 6, 0]} size={2.2} speed={0.25} opacity={night ? 0.55 : 0.3} color={night ? "#8fdcff" : "#6f8fc4"} />

      {layout?.zones.map((z) => {
        const mid = (z.arc[0] + z.arc[1]) / 2;
        const r = z.radius + 10;
        return (
          <group key={z.subnet}>
            <mesh position={[0, FLOOR + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              {/* ring arc on the floor under the neighbourhood (theta measured like the layout: +x toward +z) */}
              {/* small gaps at both ends keep neighbouring subnets visibly separate */}
              <ringGeometry args={[r - 0.35, r + 0.35, 96, 1, -z.arc[1] + 0.06, Math.max(0.05, z.arc[1] - z.arc[0] - 0.12)]} />
              <meshBasicMaterial color={night ? "#2fd3ff" : "#3d6fb0"} transparent opacity={night ? 0.35 : 0.5} toneMapped={false} />
            </mesh>
            <Text
              position={[Math.cos(mid) * (r + 4), FLOOR + 0.1, Math.sin(mid) * (r + 4)]}
              rotation={[-Math.PI / 2, 0, -mid - Math.PI / 2]}
              fontSize={2.2}
              letterSpacing={0.18}
              color={night ? "#5fd8ff" : "#3d5f90"}
              anchorX="center"
              anchorY="middle"
            >
              {`${z.subnet}.x`}
            </Text>
          </group>
        );
      })}
    </>
  );
}
