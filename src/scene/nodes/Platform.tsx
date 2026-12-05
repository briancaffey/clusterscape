"use client";

// A floating tech platform: tapered brushed-metal hull, an inset deck plate,
// a neon hex trim (emissive, blooms), six corner pylons with beacon tips and a
// soft energy cone underneath. Shared by node islands and GitOps stations.

import { useMemo } from "react";
import * as THREE from "three";
import { useStore } from "@/state/store";
import { PALETTES } from "../palette";

export interface PlatformProps {
  radius: number;
  trim: string; // neon trim colour
  deckColor?: string;
  active?: boolean; // hovered/selected/highlighted → brighter trim
  segments?: number; // 6 = hex, 8 = octagon, 48 = disc
  height?: number;
  pylons?: boolean;
}

export function Platform({ radius: r, trim, deckColor, active = false, segments = 6, height = 2.4, pylons = true }: PlatformProps) {
  const theme = useStore((s) => s.theme);
  const pal = PALETTES[theme];
  const night = theme === "night";
  const corners = useMemo(
    () =>
      Array.from({ length: segments <= 8 ? segments : 0 }, (_, i) => {
        // cylinderGeometry puts vertex 0 at +z; match it so pylons sit on corners
        const a = (i / segments) * Math.PI * 2;
        return [Math.sin(a) * r * 0.985, Math.cos(a) * r * 0.985] as const;
      }),
    [r, segments],
  );
  const trimIntensity = active ? 3.2 : night ? 1.6 : 0.8;

  return (
    <group>
      {/* hull */}
      <mesh position={[0, -height / 2 - 0.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r * 0.74, height, segments]} />
        <meshPhysicalMaterial color={pal.deck} metalness={0.78} roughness={0.36} clearcoat={0.5} clearcoatRoughness={0.3} envMapIntensity={1.2} />
      </mesh>
      {/* deck plate */}
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <cylinderGeometry args={[r * 0.965, r * 0.965, 0.22, segments]} />
        <meshPhysicalMaterial color={deckColor ?? pal.deckTop} metalness={0.35} roughness={0.55} clearcoat={0.3} envMapIntensity={0.8} />
      </mesh>
      {/* neon trim along the deck edge */}
      <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, segments <= 8 ? Math.PI / 2 : 0]}>
        <ringGeometry args={[r * 0.968, r * 1.01, segments, 1]} />
        <meshBasicMaterial color={trim} toneMapped={false} transparent opacity={0.95} />
      </mesh>
      {/* lower hull seam light */}
      <mesh position={[0, -height * 0.62, 0]} rotation={[-Math.PI / 2, 0, segments <= 8 ? Math.PI / 2 : 0]}>
        <ringGeometry args={[r * 0.83, r * 0.85, segments, 1]} />
        <meshBasicMaterial color={trim} toneMapped={false} transparent opacity={0.35} />
      </mesh>
      {/* underside energy cone */}
      <mesh position={[0, -height - 2.2, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[r * 0.6, 4.2, segments > 8 ? 32 : segments, 1, true]} />
        <meshBasicMaterial color={trim} transparent opacity={night ? 0.05 : 0.025} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <pointLight position={[0, -height - 1.5, 0]} intensity={night ? 30 : 8} distance={r * 3.2} color={trim} />

      {/* corner pylons */}
      {pylons &&
        corners.map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 0.35, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.16, 0.7, 8]} />
              <meshStandardMaterial color={pal.deck} metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.78, 0]}>
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshStandardMaterial color={trim} emissive={trim} emissiveIntensity={trimIntensity * 1.4} toneMapped={false} />
            </mesh>
          </group>
        ))}
    </group>
  );
}
