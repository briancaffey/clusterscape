"use client";

// One leg of a flow: a lifted Bezier arc (thin, dashed, drifting) with a
// packet that travels along it. `mode`:
//   ambient — faint line, small packet looping slowly (the scene at rest)
//   active  — bright line, big packet, light trail (a tour step plays this leg)
//   done    — solid dim line (a leg the story already covered)
//   hidden  — nothing

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line, Trail } from "@react-three/drei";
import * as THREE from "three";
import type { FlowLeg } from "@/model/flows/gitops";
import { Packet } from "./Packet";

export type ArcMode = "ambient" | "active" | "done" | "hidden";

export function useArc(leg: FlowLeg) {
  return useMemo(() => {
    const a = new THREE.Vector3(...leg.from);
    const b = new THREE.Vector3(...leg.to);
    const mid = a.clone().lerp(b, 0.5);
    mid.y = Math.max(a.y, b.y) + leg.lift;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    return { curve, points: curve.getPoints(64) };
  }, [leg]);
}

export function FlowArc({ leg, mode, speed = 0.22, phase = 0 }: { leg: FlowLeg; mode: ArcMode; speed?: number; phase?: number }) {
  const { curve, points } = useArc(leg);
  const line = useRef<React.ComponentRef<typeof Line>>(null);
  const packet = useRef<THREE.Group>(null);
  const t = useRef(phase);
  const active = mode === "active";

  useFrame((_, dt) => {
    // dashes drift toward the destination
    const mat = (line.current as unknown as { material?: { dashOffset: number } })?.material;
    if (mat) mat.dashOffset -= dt * (active ? 2.2 : 0.6);
    if (!packet.current) return;
    t.current = (t.current + dt * (active ? 0.5 : speed)) % 1;
    const eased = active ? 1 - Math.pow(1 - t.current, 2) : t.current;
    packet.current.position.copy(curve.getPoint(eased));
  });

  if (mode === "hidden") return null;
  return (
    <group>
      <Line
        ref={line}
        points={points}
        color={leg.color}
        lineWidth={active ? 3.2 : mode === "done" ? 1.6 : 1.1}
        dashed={mode !== "done"}
        dashSize={active ? 1.4 : 0.8}
        gapSize={active ? 0.6 : 1.2}
        transparent
        opacity={active ? 1 : mode === "done" ? 0.45 : 0.22}
        toneMapped={false}
      />
      {mode !== "done" && (
        <group ref={packet}>
          {active ? (
            <Trail width={2.2} length={7} color={leg.color} attenuation={(w) => w * w} decay={1.2}>
              <Packet kind={leg.kind} color={leg.color} size={1.25} />
            </Trail>
          ) : (
            <Packet kind={leg.kind} color={leg.color} size={0.55} dim />
          )}
        </group>
      )}
    </group>
  );
}
