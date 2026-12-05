"use client";

// What travels along a flow, shaped by what it is:
//   commit → a glowing orb (a git object)
//   signal → a small spinning diamond (a webhook / poll)
//   image  → a miniature shipping container (what Harbor stores)
//   sync   → a ring (Argo applying desired state)

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { PacketKind } from "@/model/flows/gitops";

export function Packet({ kind, color, size = 1, dim = false }: { kind: PacketKind; color: string; size?: number; dim?: boolean }) {
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * (kind === "signal" ? 4 : 1.2);
  });
  const glow = dim ? 1.2 : 3.2;
  return (
    <group ref={spin} scale={size}>
      {kind === "commit" && (
        <mesh>
          <sphereGeometry args={[0.32, 20, 20]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} toneMapped={false} />
        </mesh>
      )}
      {kind === "signal" && (
        <mesh>
          <octahedronGeometry args={[0.32]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} toneMapped={false} />
        </mesh>
      )}
      {kind === "image" && (
        <mesh>
          <boxGeometry args={[0.8, 0.38, 0.38]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow * 0.6} metalness={0.4} roughness={0.4} toneMapped={false} />
        </mesh>
      )}
      {kind === "sync" && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.34, 0.08, 10, 32]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} toneMapped={false} />
        </mesh>
      )}
      {!dim && <pointLight intensity={8} distance={7} color={color} />}
    </group>
  );
}
