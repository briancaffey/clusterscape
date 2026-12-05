"use client";

// The M1 MacBook: where every change starts. A laptop on the deck whose
// screen scrolls code lines, with a soft screen glow.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StationLayout } from "@/model/layout";
import { Station } from "./Station";

const LINES = 9;

export function Workstation({ station }: { station: StationLayout }) {
  const lines = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!lines.current) return;
    const t = clock.elapsedTime;
    lines.current.children.forEach((c, i) => {
      const m = c as THREE.Mesh;
      const phase = (t * 0.8 + i * 0.37) % 1;
      const width = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1; // stable per line
      const s = 0.15 + width * 0.85 * Math.min(1, phase * 3); // "typing" sweep
      m.scale.x = s;
      m.position.x = 1.15 * s; // keep lines left-aligned
    });
  });
  return (
    <Station station={station} labelY={5.4}>
      <group position={[0, 0.05, 0]} rotation={[0, Math.PI / 4, 0]} scale={1.3}>
        {/* base */}
        <mesh position={[0, 0.06, 0]} castShadow>
          <boxGeometry args={[3.2, 0.12, 2.2]} />
          <meshPhysicalMaterial color="#c9ced8" metalness={0.9} roughness={0.28} />
        </mesh>
        {/* keyboard well */}
        <mesh position={[0, 0.125, 0.15]}>
          <boxGeometry args={[2.7, 0.01, 1.1]} />
          <meshStandardMaterial color="#1b1f27" roughness={0.8} />
        </mesh>
        {/* screen */}
        <group position={[0, 0.12, -1.08]} rotation={[-0.22, 0, 0]}>
          <mesh position={[0, 1.05, 0]} castShadow>
            <boxGeometry args={[3.2, 2.1, 0.08]} />
            <meshPhysicalMaterial color="#c9ced8" metalness={0.9} roughness={0.28} />
          </mesh>
          <mesh position={[0, 1.07, 0.045]}>
            <planeGeometry args={[2.95, 1.85]} />
            <meshBasicMaterial color="#0a1222" toneMapped={false} />
          </mesh>
          <group ref={lines} position={[-1.3, 1.78, 0.05]}>
            {Array.from({ length: LINES }, (_, i) => (
              <mesh key={i} position={[0, -i * 0.18, 0]}>
                <planeGeometry args={[2.3, 0.07]} />
                <meshBasicMaterial color={["#7ee0ff", "#ff9ee6", "#b6f58a", "#ffd27a"][i % 4]} toneMapped={false} />
              </mesh>
            ))}
          </group>
          <pointLight position={[0, 1.1, 1.2]} intensity={6} distance={6} color="#9fd8ff" />
        </group>
      </group>
    </Station>
  );
}
