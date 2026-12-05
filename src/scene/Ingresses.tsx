"use client";

// The gateways: every web UI is reached through Traefik (`*.lan`) or a
// Tailscale proxy (tailnet). Instead of 70-odd loose rings, each is one
// structure — a Traefik arch whose face is a board of lit slots (one per LAN
// host), and a violet tailnet relay mast. Hover a slot for its host; click
// for the ingress; its beam reaches down to the service it routes to.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Line, Text } from "@react-three/drei";
import * as THREE from "three";
import { useStore } from "@/state/store";
import { ids, type IngressInfo } from "@/model/types";
import type { GatewayLayout } from "@/model/layout";
import { usePick, useFocus } from "./interact";
import { Label } from "./Label";

const COLOR = { traefik: "#69f0b4", tailnet: "#b48cff" } as const;
const TITLE = { traefik: ["Traefik gateway", "*.lan → services"], tailnet: ["Tailnet relay", "remote access, tailnet only"] } as const;

export function Ingresses() {
  const snapshot = useStore((s) => s.snapshot)!;
  const layout = useStore((s) => s.layout)!;
  const routes = useMemo(() => snapshot.edges.filter((e) => e.type === "routes-to"), [snapshot]);
  return (
    <group>
      {layout.gateways.map((g) => (
        <Gateway key={g.id} g={g} />
      ))}
      {snapshot.ingresses.map((ing) => {
        const id = ids.ingress(ing.ns, ing.name);
        const place = layout.placements.get(id);
        if (!place) return null;
        return <Slot key={id} ing={ing} id={id} position={place.position} routes={routes} />;
      })}
    </group>
  );
}

function Gateway({ g }: { g: GatewayLayout }) {
  const color = COLOR[g.id];
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (glow.current) glow.current.opacity = 0.55 + Math.sin(clock.elapsedTime * 1.3) * 0.2;
  });
  const [title, sub] = TITLE[g.id];
  return (
    <group position={g.position} rotation={[0, g.rotationY, 0]}>
      {/* back panel */}
      <mesh position={[0, g.height / 2, -0.5]} receiveShadow>
        <boxGeometry args={[g.width, g.height, 0.4]} />
        <meshPhysicalMaterial color="#141c2c" metalness={0.8} roughness={0.35} clearcoat={0.4} />
      </mesh>
      {/* pillars + lintel (an arch for Traefik, a single mast for tailnet) */}
      {g.id === "traefik" ? (
        <>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[(s * (g.width + 1.2)) / 2, g.height / 2 + 0.6, -0.3]} castShadow>
              <boxGeometry args={[1, g.height + 1.2, 1.2]} />
              <meshPhysicalMaterial color="#1c2638" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0, g.height + 1.2, -0.3]} castShadow>
            <boxGeometry args={[g.width + 2.2, 0.9, 1.2]} />
            <meshPhysicalMaterial color="#1c2638" metalness={0.85} roughness={0.3} />
          </mesh>
        </>
      ) : (
        <mesh position={[0, g.height / 2 + 2, -0.6]} castShadow>
          <cylinderGeometry args={[0.25, 0.45, g.height + 4, 10]} />
          <meshPhysicalMaterial color="#1c2638" metalness={0.85} roughness={0.3} />
        </mesh>
      )}
      {/* neon frame */}
      <mesh position={[0, g.height / 2, -0.28]}>
        <planeGeometry args={[g.width + 0.2, g.height + 0.2]} />
        <meshBasicMaterial ref={glow} color={color} transparent opacity={0.6} toneMapped={false} />
      </mesh>
      <mesh position={[0, g.height / 2, -0.27]}>
        <planeGeometry args={[g.width, g.height]} />
        <meshBasicMaterial color="#0a1220" toneMapped={false} />
      </mesh>
      <Label position={[0, g.height + 3, 0]} title={title} subtitle={`${sub} · ${g.count} hosts`} accent={color} size={1.1} screenMin={12} />
    </group>
  );
}

function Slot({ ing, id, position, routes }: { ing: IngressInfo; id: string; position: [number, number, number]; routes: { from: string; to: string }[] }) {
  const layout = useStore((s) => s.layout)!;
  const pick = usePick(id);
  const { active } = useFocus(id);
  const color = ing.className === "tailscale" ? COLOR.tailnet : COLOR.traefik;
  const beams = active
    ? routes
        .filter((e) => e.from === id)
        .map((e) => layout.placements.get(e.to)?.position)
        .filter((p): p is [number, number, number] => !!p)
    : [];
  return (
    <group>
      <mesh position={position} {...pick} scale={active ? 1.5 : 1}>
        <boxGeometry args={[0.95, 0.95, 0.2]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 3 : 1.1} toneMapped={false} />
      </mesh>
      {active && (
        <Billboard position={[position[0], position[1] + 1, position[2]]}>
          <Text fontSize={0.6} color="#eafff6" outlineWidth={0.04} outlineColor="#050913" anchorY="bottom">
            {ing.hosts[0] ?? ing.name}
          </Text>
        </Billboard>
      )}
      {beams.map((to, i) => (
        <Line key={i} points={[position, [(position[0] + to[0]) / 2, Math.max(position[1], to[1]) + 8, (position[2] + to[2]) / 2], to]} color={color} lineWidth={1.6} transparent opacity={0.8} toneMapped={false} />
      ))}
    </group>
  );
}
