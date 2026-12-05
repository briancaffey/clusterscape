"use client";

// The Forgejo Actions runner (dind on a2): a workshop where images are built.
// An assembly ring spins around a build chamber; the chamber colour is the
// latest run's result (green success, red failure, amber running), and a
// half-built container hovers inside while the most recent run is fresh.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StationLayout } from "@/model/layout";
import { useStore } from "@/state/store";
import { NEON, STATION_COLOR } from "../palette";
import { Station } from "./Station";

export function Runner({ station }: { station: StationLayout }) {
  const systems = useStore((s) => s.systems);
  const latest = useMemo(() => {
    const runs = (systems?.forge.repos ?? []).flatMap((r) => r.runs.map((w) => ({ ...w, repo: r.name })));
    return runs.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
  }, [systems]);
  const color = !latest ? NEON.white : latest.status === "success" ? NEON.lime : latest.status === "failure" ? NEON.red : NEON.amber;
  const ring = useRef<THREE.Group>(null);
  const crate = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, dt) => {
    if (ring.current) ring.current.rotation.y += dt * 0.9;
    if (crate.current) {
      crate.current.rotation.y = clock.elapsedTime * 0.6;
      crate.current.position.y = 2.1 + Math.sin(clock.elapsedTime * 1.4) * 0.15;
    }
  });
  return (
    <Station station={station} labelY={6.2} subtitle={latest ? `last: ${latest.repo} #${latest.number} · ${latest.status}` : "no runs"}>
      {/* build chamber */}
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[1.35, 1.5, 3.2, 8, 1, true]} />
        <meshPhysicalMaterial color="#9fd0ff" transmission={0.8} roughness={0.1} thickness={0.3} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 3.25, 0]}>
        <cylinderGeometry args={[1.6, 1.6, 0.18, 8]} />
        <meshStandardMaterial color="#1c2638" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh ref={crate} position={[0, 2.1, 0]}>
        <boxGeometry args={[1.3, 0.75, 0.75]} />
        <meshStandardMaterial color={STATION_COLOR.harbor} emissive={STATION_COLOR.harbor} emissiveIntensity={0.6} wireframe />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[1.1, 1.1, 0.3, 32]} />
        <meshStandardMaterial color="#111827" emissive={color} emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
      {/* assembly ring with robotic arms */}
      <group ref={ring} position={[0, 1.6, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.3, 0.07, 8, 64]} />
          <meshBasicMaterial color={STATION_COLOR.runner} toneMapped={false} />
        </mesh>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 2.3, 0, Math.sin(a) * 2.3]} rotation={[0, -a, Math.PI / 2]}>
              <boxGeometry args={[0.18, 1.1, 0.18]} />
              <meshStandardMaterial color="#2a3346" metalness={0.8} roughness={0.3} emissive={STATION_COLOR.runner} emissiveIntensity={0.5} />
            </mesh>
          );
        })}
      </group>
      <pointLight position={[0, 2, 0]} intensity={10} distance={8} color={color} />
    </Station>
  );
}
