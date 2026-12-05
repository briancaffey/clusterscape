"use client";

// Golden gyroscope crown over the control plane.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export function Crown({ radius, y = 8 }: { radius: number; y?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.elapsedTime * 0.35;
    ref.current.position.y = y + Math.sin(clock.elapsedTime * 0.9) * 0.15;
  });
  const R = Math.min(radius * 0.32, 2.6);
  return (
    <group ref={ref} position={[0, y, 0]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[Math.PI / 2 + i * 0.55, i * 1.05, 0]}>
          <torusGeometry args={[R * (1 - i * 0.16), 0.05, 10, 80]} />
          <meshStandardMaterial color="#d8a94a" emissive="#ffcf6e" emissiveIntensity={2.4 - i * 0.4} metalness={0.9} roughness={0.2} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
