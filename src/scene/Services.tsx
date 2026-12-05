"use client";

// Services are contextual: with ~200 of them, drawing every ring all the time
// was pure repetition. A service's ring (and its beams down to the pods it
// selects) appears only when something related is in focus — its namespace,
// one of its pods, or the service itself (via the detail panel / a tour).

import { useMemo } from "react";
import { Line } from "@react-three/drei";
import { useStore, nsColor } from "@/state/store";
import { ids } from "@/model/types";
import { usePick } from "./interact";

export function Services() {
  const snapshot = useStore((s) => s.snapshot)!;
  const layout = useStore((s) => s.layout)!;
  const hovered = useStore((s) => s.hovered);
  const selected = useStore((s) => s.selected);
  const highlight = useStore((s) => s.highlight);

  const selects = useMemo(() => snapshot.edges.filter((e) => e.type === "selects"), [snapshot]);

  const shown = useMemo(() => {
    const focus = [hovered, selected, ...highlight].filter(Boolean) as string[];
    const out = new Set<string>();
    for (const f of focus) {
      if (f.startsWith("service:")) out.add(f);
      else if (f.startsWith("namespace:")) {
        const ns = f.slice("namespace:".length);
        snapshot.services.filter((s) => s.ns === ns).forEach((s) => out.add(ids.service(s.ns, s.name)));
      } else if (f.startsWith("pod:")) selects.filter((e) => e.to === f).forEach((e) => out.add(e.from));
    }
    return out;
  }, [hovered, selected, highlight, snapshot, selects]);

  return (
    <group>
      {[...shown].map((id) => {
        const place = layout.placements.get(id);
        if (!place) return null;
        const ns = id.slice("service:".length).split("/")[0];
        const beams = selects
          .filter((e) => e.from === id)
          .map((e) => layout.placements.get(e.to)?.position)
          .filter((p): p is [number, number, number] => !!p);
        return <ServiceRing key={id} id={id} position={place.position} color={nsColor(ns)} beams={beams} active={hovered === id || selected === id} />;
      })}
    </group>
  );
}

function ServiceRing({
  id,
  position,
  color,
  beams,
  active,
}: {
  id: string;
  position: [number, number, number];
  color: string;
  beams: [number, number, number][];
  active: boolean;
}) {
  const pick = usePick(id);
  return (
    <group>
      <mesh position={position} rotation={[Math.PI / 2, 0, 0]} {...pick}>
        <torusGeometry args={[0.9, 0.07, 12, 48]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 2.6 : 1.4} toneMapped={false} />
      </mesh>
      {beams.map((to, i) => (
        <Line key={i} points={[position, to]} color={color} lineWidth={1.4} transparent opacity={active ? 0.8 : 0.45} toneMapped={false} />
      ))}
    </group>
  );
}
