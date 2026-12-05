"use client";

// Argo CD as a control tower. Every Application is a bead on one of three
// orbit rings around the tower (grouped by health): green Synced+Healthy,
// amber OutOfSync, red Degraded/Missing. The tower's beacon sweeps like a
// radar — Argo is constantly comparing git to the cluster.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StationLayout } from "@/model/layout";
import { sysIds, type ArgoApp } from "@/model/systems";
import { useStore } from "@/state/store";
import { usePick, useFocus } from "../interact";
import { NEON, STATION_COLOR } from "../palette";
import { Station } from "./Station";

export const appColor = (a: ArgoApp) =>
  a.health === "Degraded" || a.health === "Missing" ? NEON.red : a.sync !== "Synced" ? NEON.amber : a.health === "Healthy" ? NEON.lime : NEON.blue;

export function ArgoTower({ station }: { station: StationLayout }) {
  const systems = useStore((s) => s.systems);
  const apps = useMemo(() => [...(systems?.argo.apps ?? [])].sort((a, b) => a.name.localeCompare(b.name)), [systems]);
  const healthy = apps.filter((a) => a.sync === "Synced" && a.health === "Healthy").length;
  const rings = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rings.current) rings.current.rotation.y += dt * 0.12;
    if (beam.current) beam.current.rotation.y += dt * 1.6;
  });
  const per = Math.ceil(apps.length / 3) || 1;
  return (
    <Station station={station} labelY={10.2} subtitle={`${apps.length} apps · ${healthy} synced & healthy`}>
      {/* tower */}
      <mesh position={[0, 3.2, 0]} castShadow>
        <cylinderGeometry args={[0.55, 1.1, 6.4, 8]} />
        <meshPhysicalMaterial color="#1f2a3d" metalness={0.85} roughness={0.28} clearcoat={0.5} />
      </mesh>
      <mesh position={[0, 6.7, 0]}>
        <sphereGeometry args={[0.75, 24, 24]} />
        <meshStandardMaterial color="#110a10" emissive={STATION_COLOR.argocd} emissiveIntensity={2.6} toneMapped={false} />
      </mesh>
      <group ref={beam} position={[0, 6.7, 0]}>
        <mesh position={[2.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.7, 5.2, 16, 1, true]} />
          <meshBasicMaterial color={STATION_COLOR.argocd} transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <pointLight position={[0, 6.7, 0]} intensity={18} distance={14} color={STATION_COLOR.argocd} />
      <group ref={rings}>
        {[0, 1, 2].map((ring) => {
          const slice = apps.slice(ring * per, ring * per + per);
          const R = 2.6 + ring * 1.35;
          const y = 1.6 + ring * 1.5;
          return (
            <group key={ring} position={[0, y, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[R, 0.03, 6, 96]} />
                <meshBasicMaterial color={STATION_COLOR.argocd} transparent opacity={0.35} toneMapped={false} />
              </mesh>
              {slice.map((a, k) => {
                const t = (k / slice.length) * Math.PI * 2;
                return <Bead key={a.name} app={a} pos={[Math.cos(t) * R, 0, Math.sin(t) * R]} />;
              })}
            </group>
          );
        })}
      </group>
    </Station>
  );
}

function Bead({ app, pos }: { app: ArgoApp; pos: [number, number, number] }) {
  const id = sysIds.app(app.name);
  const pick = usePick(id);
  const { active } = useFocus(id);
  const c = appColor(app);
  return (
    <mesh position={pos} {...pick} scale={active ? 1.8 : 1}>
      <sphereGeometry args={[0.2, 14, 14]} />
      <meshStandardMaterial color={c} emissive={c} emissiveIntensity={active ? 3 : 1.6} toneMapped={false} />
    </mesh>
  );
}
