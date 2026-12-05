"use client";

// RAM and disk utilization tanks on the deck: glass cylinders whose glowing
// fill level is the real number from Prometheus. Tank width scales with the
// absolute capacity (a 128 GB machine gets a fatter RAM tank than an 8 GB one),
// so size means something at a glance. Red when above 90%.

import type { NodeMetrics } from "@/model/types";
import { NEON } from "../palette";

const GB = 1024 ** 3;

export function Gauges({ radius, metrics, pick }: { radius: number; metrics: NodeMetrics; pick: object }) {
  const tanks = [
    { key: "ram", used: metrics.memUsedBytes, total: metrics.memTotalBytes, color: NEON.blue, angle: Math.PI * 0.3, scale: 128 * GB },
    { key: "disk", used: metrics.diskUsedBytes, total: metrics.diskTotalBytes, color: NEON.lime, angle: Math.PI * 0.16, scale: 4000 * GB },
  ];
  return (
    <group>
      {tanks.map((t) => {
        if (t.used == null || !t.total) return null;
        const pct = Math.min(t.used / t.total, 1);
        const w = 0.26 + Math.sqrt(Math.min(t.total / t.scale, 1)) * 0.38;
        const r = radius * 0.74;
        const H = 2.6;
        const hue = pct > 0.9 ? NEON.red : t.color;
        return (
          <group key={t.key} position={[Math.cos(t.angle) * r, H / 2, Math.sin(t.angle) * r]} {...pick}>
            <mesh castShadow>
              <cylinderGeometry args={[w, w, H, 24, 1, true]} />
              <meshPhysicalMaterial color="#d8ecff" transmission={0.9} thickness={0.2} roughness={0.05} transparent opacity={0.35} />
            </mesh>
            <mesh position={[0, -H / 2 + (H * pct) / 2, 0]}>
              <cylinderGeometry args={[w * 0.82, w * 0.82, Math.max(H * pct, 0.04), 20]} />
              <meshStandardMaterial color={hue} emissive={hue} emissiveIntensity={1.8} toneMapped={false} />
            </mesh>
            {[1, -1].map((s) => (
              <mesh key={s} position={[0, (s * H) / 2, 0]}>
                <cylinderGeometry args={[w * 1.12, w * 1.12, 0.1, 24]} />
                <meshStandardMaterial color="#1c2638" metalness={0.9} roughness={0.3} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}
