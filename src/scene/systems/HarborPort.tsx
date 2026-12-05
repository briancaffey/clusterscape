"use client";

// Harbor as a container port. The `apps` project — images built here — are
// shipping containers stacked in the yard: one container per repository,
// length ∝ image size (log), coloured by repo, the freshest push glowing. The
// pull-through caches (docker.io, ghcr.io) are piers along the edge whose
// stacks show how many upstream images are cached. A gantry crane slides over
// the yard (it's what "moves containers around").

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import * as THREE from "three";
import type { StationLayout } from "@/model/layout";
import { sysIds, type HarborRepo } from "@/model/systems";
import { sortApps, yardSlot } from "@/model/layout/slots";
import { useStore } from "@/state/store";
import { usePick, useFocus } from "../interact";
import { STATION_COLOR } from "../palette";
import { Station } from "./Station";

const HUES = ["#ff8a3d", "#3ef0ff", "#a6ff4d", "#ff3df2", "#ffd27a", "#8b5cff", "#4d9fff", "#ff6b8b"];
const DAY = 86400e3;

export function HarborPort({ station }: { station: StationLayout }) {
  const systems = useStore((s) => s.systems);
  const projects = systems?.harbor.projects ?? [];
  const apps = useMemo(() => sortApps(projects), [projects]);
  const proxies = projects.filter((p) => p.proxy);
  const total = projects.reduce((n, p) => n + p.repos.length, 0);
  const now = systems ? new Date(systems.capturedAt).getTime() : Date.now();

  return (
    <Station station={station} labelY={7.4} subtitle={`${total} images · ${apps.length} built here`}>
      {apps.map((r, i) => (
        <Container key={r.name} repo={r} pos={yardSlot(i)} hue={HUES[i % HUES.length]} fresh={!!r.latest?.pushedAt && now - new Date(r.latest.pushedAt).getTime() < DAY} />
      ))}
      {proxies.map((p, i) => (
        <Pier key={p.name} name={p.upstream ?? p.name} count={p.repos.length} x={-3 + i * 6} z={station.radius * 0.62} />
      ))}
      <Gantry span={station.radius * 1.3} />
    </Station>
  );
}

function Container({ repo, pos, hue, fresh }: { repo: HarborRepo; pos: [number, number, number]; hue: string; fresh: boolean }) {
  const id = sysIds.image("apps", repo.name);
  const pick = usePick(id);
  const { active } = useFocus(id);
  const gb = (repo.latest?.sizeBytes ?? 3e8) / 1e9;
  const len = 1.4 + Math.min(1.3, Math.log2(1 + gb) * 0.55);
  return (
    <group position={pos} {...pick}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[len, 0.82, 0.82]} />
        <meshPhysicalMaterial color={hue} metalness={0.55} roughness={0.42} clearcoat={0.3} emissive={hue} emissiveIntensity={active ? 0.8 : fresh ? 0.35 : 0.05} />
      </mesh>
      {/* corrugation */}
      {Array.from({ length: Math.floor(len / 0.22) }, (_, k) => (
        <mesh key={k} position={[-len / 2 + 0.11 + k * 0.22, 0, 0.415]}>
          <planeGeometry args={[0.05, 0.7]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.25} />
        </mesh>
      ))}
      {active && (
        <Billboard position={[0, 0.85, 0]}>
          <Text fontSize={0.34} color="#e6faff" outlineWidth={0.025} outlineColor="#050913" anchorY="bottom">
            {repo.name}
          </Text>
        </Billboard>
      )}
    </group>
  );
}

function Pier({ name, count, x, z }: { name: string; count: number; x: number; z: number }) {
  const stacks = Math.min(5, Math.ceil(count / 16));
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[5, 0.3, 1.8]} />
        <meshStandardMaterial color="#2a3346" metalness={0.6} roughness={0.5} />
      </mesh>
      {Array.from({ length: stacks }, (_, k) => (
        <mesh key={k} position={[-1.8 + k * 0.9, 0.62 + 0, 0]} castShadow>
          <boxGeometry args={[0.7, 0.6, 1.2]} />
          <meshStandardMaterial color="#5a6f92" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
      <Billboard position={[0, 1.6, 0]}>
        <Text fontSize={0.42} color="#bfefff" outlineWidth={0.025} outlineColor="#050913">
          {`${name} cache · ${count}`}
        </Text>
      </Billboard>
    </group>
  );
}

function Gantry({ span }: { span: number }) {
  const trolley = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (trolley.current) trolley.current.position.x = Math.sin(clock.elapsedTime * 0.35) * span * 0.32;
  });
  const legH = 4.2;
  return (
    <group position={[0, 0, -0.6]}>
      {[-1, 1].flatMap((s) =>
        [-1.4, 1.4].map((z) => (
          <mesh key={`${s}${z}`} position={[(s * span) / 2, legH / 2, z]} castShadow>
            <boxGeometry args={[0.18, legH, 0.18]} />
            <meshStandardMaterial color="#ffb547" metalness={0.6} roughness={0.4} />
          </mesh>
        )),
      )}
      {[-1, 1].map((s) => (
        <mesh key={`x${s}`} position={[(s * span) / 2, legH - 0.2, 0]}>
          <boxGeometry args={[0.16, 0.16, 3]} />
          <meshStandardMaterial color="#ffb547" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, legH, 0]} castShadow>
        <boxGeometry args={[span + 0.3, 0.32, 0.5]} />
        <meshStandardMaterial color="#ffb547" metalness={0.6} roughness={0.4} />
      </mesh>
      <group ref={trolley} position={[0, legH - 0.3, 0]}>
        <mesh>
          <boxGeometry args={[0.8, 0.4, 0.8]} />
          <meshStandardMaterial color="#2a3346" emissive={STATION_COLOR.harbor} emissiveIntensity={1.2} />
        </mesh>
        <mesh position={[0, -1.1, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 2, 6]} />
          <meshBasicMaterial color="#9fb3cf" />
        </mesh>
      </group>
    </group>
  );
}
