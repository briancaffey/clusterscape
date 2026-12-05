"use client";

// Billboarded label: a bold title, an optional subtitle and a soft dark plate
// behind both so text stays readable over neon and bloom.

import { Billboard, Text } from "@react-three/drei";
import { useStore } from "@/state/store";
import { PALETTES } from "./palette";

export function Label({
  position,
  title,
  subtitle,
  accent,
  size = 1,
}: {
  position: [number, number, number];
  title: string;
  subtitle?: string;
  accent?: string;
  size?: number;
}) {
  const theme = useStore((s) => s.theme);
  const pal = PALETTES[theme];
  const w = Math.max(title.length * 0.62, (subtitle?.length ?? 0) * 0.27) * size + 1.2 * size;
  const h = (subtitle ? 1.75 : 1.2) * size;
  return (
    <Billboard position={position}>
      <mesh position={[0, subtitle ? -0.3 * size : 0, -0.02]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={pal.bg} transparent opacity={theme === "night" ? 0.62 : 0.55} toneMapped={false} depthWrite={false} />
      </mesh>
      {accent && (
        <mesh position={[-w / 2 + 0.06 * size, subtitle ? -0.3 * size : 0, -0.01]}>
          <planeGeometry args={[0.1 * size, h]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      )}
      <Text fontSize={0.95 * size} color={pal.text} letterSpacing={0.04} anchorY="middle" fontWeight={700}>
        {title}
      </Text>
      {subtitle && (
        <Text position={[0, -0.82 * size, 0]} fontSize={0.4 * size} color={pal.subtext} anchorY="middle">
          {subtitle}
        </Text>
      )}
    </Billboard>
  );
}
