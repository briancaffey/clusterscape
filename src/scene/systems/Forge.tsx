"use client";

// Forgejo as a git server skyline: every repo is a tower on a grid.
// Height = commits in the last 14 days (log scale), a glowing cap = pushed in
// the last 24 h, a dim tower = quiet. The busiest repos get floating labels.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import * as THREE from "three";
import type { StationLayout } from "@/model/layout";
import { sysIds, type ForgeRepo } from "@/model/systems";
import { repoSlot, sortRepos, towerHeight } from "@/model/layout/slots";
import { useStore } from "@/state/store";
import { usePick, useFocus } from "../interact";
import { STATION_COLOR } from "../palette";
import { Station } from "./Station";

const HOUR = 3600e3;

export function Forge({ station }: { station: StationLayout }) {
  const systems = useStore((s) => s.systems);
  const repos = useMemo(() => sortRepos(systems?.forge.repos ?? []), [systems]);
  const now = systems ? new Date(systems.capturedAt).getTime() : Date.now();
  const active = repos.filter((r) => now - new Date(r.updatedAt).getTime() < 24 * HOUR).length;
  return (
    <Station station={station} labelY={Math.max(4, ...repos.map(towerHeight)) + 4.2} subtitle={`${repos.length} repos · ${active} pushed today`}>
      {repos.map((r, i) => {
        const [x, z] = repoSlot(i, repos.length, station.radius);
        return <Tower key={r.name} repo={r} x={x} z={z} hot={now - new Date(r.updatedAt).getTime() < 24 * HOUR} labelled={i < 3}
            labelLift={(i % 3) * 0.75} />;
      })}
    </Station>
  );
}

function Tower({ repo, x, z, hot, labelled, labelLift = 0 }: { repo: ForgeRepo; x: number; z: number; hot: boolean; labelled: boolean; labelLift?: number }) {
  const id = sysIds.repo(repo.name);
  const pick = usePick(id);
  const { active } = useFocus(id);
  const h = towerHeight(repo);
  const cap = useRef<THREE.MeshStandardMaterial>(null);
  const accent = STATION_COLOR.forgejo;
  useFrame(({ clock }) => {
    if (cap.current) cap.current.emissiveIntensity = hot ? 2.4 + Math.sin(clock.elapsedTime * 3 + x) * 0.8 : 0.4;
  });
  return (
    <group position={[x, 0, z]} {...pick}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.15, h, 1.15]} />
        <meshPhysicalMaterial color={active ? "#3a2a22" : "#232a38"} metalness={0.7} roughness={0.35} clearcoat={0.4} emissive={accent} emissiveIntensity={active ? 0.25 : 0} />
      </mesh>
      {/* window strips: one per ~4 commits, a cheap read of activity */}
      {Array.from({ length: Math.min(6, Math.ceil(repo.commits14d / 8)) }, (_, k) => (
        <mesh key={k} position={[0, 0.5 + k * ((h - 0.8) / 6), 0.581]}>
          <planeGeometry args={[0.8, 0.08]} />
          <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={hot ? 0.9 : 0.35} />
        </mesh>
      ))}
      <mesh position={[0, h + 0.08, 0]}>
        <boxGeometry args={[1.2, 0.16, 1.2]} />
        <meshStandardMaterial ref={cap} color="#1a1a1a" emissive={hot ? accent : "#4a5a78"} emissiveIntensity={0.4} toneMapped={false} />
      </mesh>
      {repo.private && (
        <mesh position={[0.45, h + 0.3, 0.45]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshBasicMaterial color="#ffd27a" toneMapped={false} />
        </mesh>
      )}
      {(labelled || active) && (
        <Billboard position={[0, h + 0.9 + labelLift, 0]}>
          <Text fontSize={0.48} color="#ffe3cf" outlineWidth={0.03} outlineColor="#050913" anchorY="bottom">
            {repo.name}
          </Text>
        </Billboard>
      )}
    </group>
  );
}
