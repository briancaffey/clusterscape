"use client";

// Storage stacks: each island's local-path volumes as a column of disks
// (radius ∝ log capacity, namespace colour rim, glass body). A spine runs up
// the column so it reads as one object; hover a disk for its claim.

import { useMemo } from "react";
import { useStore, nsColor } from "@/state/store";
import { ids } from "@/model/types";
import { DISK } from "@/model/layout/attachments";
import { usePick, useFocus } from "./interact";

export function Volumes() {
  const snapshot = useStore((s) => s.snapshot)!;
  const layout = useStore((s) => s.layout)!;
  const disks = useMemo(
    () =>
      snapshot.pvcs
        .map((c) => ({ c, id: ids.pvc(c.ns, c.name), place: layout.placements.get(ids.pvc(c.ns, c.name)) }))
        .filter((d) => !!d.place),
    [snapshot, layout],
  );
  // one spine per stack (stacks share x/z)
  const spines = useMemo(() => {
    const m = new Map<string, { x: number; z: number; y0: number; y1: number }>();
    for (const d of disks) {
      const [x, y, z] = d.place!.position;
      const k = `${x.toFixed(2)},${z.toFixed(2)}`;
      const s = m.get(k) ?? { x, z, y0: y, y1: y };
      s.y0 = Math.min(s.y0, y);
      s.y1 = Math.max(s.y1, y);
      m.set(k, s);
    }
    return [...m.values()];
  }, [disks]);

  return (
    <group>
      {spines.map((s, i) => (
        <group key={i}>
          <mesh position={[s.x, (s.y0 + s.y1) / 2, s.z]}>
            <cylinderGeometry args={[0.12, 0.12, s.y1 - s.y0 + 1.2, 10]} />
            <meshStandardMaterial color="#2a3346" metalness={0.9} roughness={0.3} />
          </mesh>
          <mesh position={[s.x, s.y0 - 0.4, s.z]}>
            <cylinderGeometry args={[1.5, 1.7, 0.3, 24]} />
            <meshStandardMaterial color="#1c2638" metalness={0.85} roughness={0.35} />
          </mesh>
        </group>
      ))}
      {disks.map(({ c, id, place }) => (
        <Disk key={id} id={id} ns={c.ns} position={place!.position} r={place!.scale} />
      ))}
    </group>
  );
}

function Disk({ id, ns, position, r }: { id: string; ns: string; position: [number, number, number]; r: number }) {
  const pick = usePick(id);
  const { active } = useFocus(id);
  const color = nsColor(ns);
  return (
    <group position={position} {...pick} scale={active ? 1.12 : 1}>
      <mesh castShadow>
        <cylinderGeometry args={[r, r, DISK.thick, 36]} />
        <meshPhysicalMaterial color="#c8dcff" transmission={0.6} thickness={0.3} roughness={0.15} metalness={0.2} transparent opacity={0.6} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[r * 1.01, r * 1.01, DISK.thick * 0.35, 36, 1, true]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 2.4 : 1.1} toneMapped={false} />
      </mesh>
    </group>
  );
}
