"use client";

// The GPU "reactor": a glass sheath around a glowing core whose colour follows
// GPU temperature and whose brightness follows utilization, with orbit rings
// spinning faster under load. Height scales with GPU memory class (the GB10's
// 128 GB unified memory towers over a 24 GB card).

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { tempColor } from "../palette";

export function Reactor({ temp, util, memGB, pick }: { temp: number | null; util: number | null; memGB: number; pick: object }) {
  const color = tempColor(temp);
  const rings = useRef<THREE.Group>(null);
  const core = useRef<THREE.MeshStandardMaterial>(null);
  const h = 2.2 + Math.min(memGB, 128) / 128 * 3.2;
  const load = (util ?? 0) / 100;
  useFrame(({ clock }, dt) => {
    if (rings.current) rings.current.rotation.y += dt * (0.4 + load * 3);
    if (core.current) core.current.emissiveIntensity = 2.2 + load * 3 + Math.sin(clock.elapsedTime * (1.5 + load * 6)) * 0.35;
  });
  return (
    <group position={[0, h / 2 + 0.2, 0]} {...pick}>
      <mesh castShadow>
        <cylinderGeometry args={[0.55, 0.62, h, 24, 1, true]} />
        <meshPhysicalMaterial color="#bfe9ff" transmission={0.85} thickness={0.4} roughness={0.08} metalness={0} ior={1.4} transparent opacity={0.55} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.24, 0.24, h * 0.96, 18]} />
        <meshStandardMaterial ref={core} color="#04121a" emissive={color} emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
      {/* caps */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, (s * h) / 2, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.18, 24]} />
          <meshStandardMaterial color="#1c2638" metalness={0.9} roughness={0.25} />
        </mesh>
      ))}
      <group ref={rings}>
        {[0.25, -0.2].map((y, i) => (
          <mesh key={i} position={[0, y * h, 0]} rotation={[Math.PI / 2 + (i ? 0.35 : -0.35), 0, 0]}>
            <torusGeometry args={[0.95 + i * 0.18, 0.035, 8, 64]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <pointLight intensity={14 + load * 30} distance={16} color={color} />
    </group>
  );
}
