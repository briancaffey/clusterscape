"use client";

// Beacons mark whatever the story is about: a soft vertical light column and
// an expanding ground ring at each highlighted entity. Decoupled from the
// entities themselves — anything resolvePosition() knows can be highlighted.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStore } from "@/state/store";
import { resolvePosition } from "@/model/positions";

export function Beacons() {
  const highlight = useStore((s) => s.highlight);
  const layout = useStore((s) => s.layout);
  const systems = useStore((s) => s.systems);
  if (!layout || highlight.length === 0) return null;
  return (
    <group>
      {highlight.map((id, i) => {
        const p = resolvePosition(id, layout, systems);
        return p ? <Beacon key={id} position={p} delay={i * 0.4} /> : null;
      })}
    </group>
  );
}

function Beacon({ position, delay }: { position: [number, number, number]; delay: number }) {
  const ring = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const t = ((clock.elapsedTime + delay) % 1.8) / 1.8;
    if (ring.current) ring.current.scale.setScalar(0.6 + t * 2.6);
    if (mat.current) mat.current.opacity = (1 - t) * 0.9;
  });
  return (
    <group position={position}>
      <mesh position={[0, 4.5, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 9, 8, 1, true]} />
        <meshBasicMaterial color="#eaf6ff" transparent opacity={0.55} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, 9.1, 0]}>
        <octahedronGeometry args={[0.28]} />
        <meshBasicMaterial color="#eaf6ff" toneMapped={false} />
      </mesh>
      <mesh ref={ring} position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 1.05, 48]} />
        <meshBasicMaterial ref={mat} color="#eaf6ff" transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}
