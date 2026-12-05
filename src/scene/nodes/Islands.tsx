"use client";

// Node islands: one Platform per machine, with namespace pads, the GPU
// reactor, RAM/disk tanks, a CPU-load ring, the control-plane crown and a
// label. Everything is a real number from the snapshot.

import { useMemo } from "react";
import { useStore, nsColor } from "@/state/store";
import { ids, type NodeInfo } from "@/model/types";
import { machineClass, MACHINE_LOOK } from "@/model/hardware";
import type { IslandLayout } from "@/model/layout";
import { usePick, useFocus } from "../interact";
import { PALETTES, tempColor } from "../palette";
import { Platform } from "./Platform";
import { Reactor } from "./Reactor";
import { Gauges } from "./Gauges";
import { Crown } from "./Crown";
import { Label } from "../Label";

/** GPU memory class (GB) from the product label; the GB10 is unified memory. */
export function gpuMemGB(model: string | null): number {
  if (!model) return 0;
  if (/GB10/i.test(model)) return 128;
  const m = model.match(/(\d+)\s*GB/i);
  if (m) return Number(m[1]);
  if (/4090|5090/.test(model)) return 24;
  return 16;
}

export function Islands() {
  const snapshot = useStore((s) => s.snapshot)!;
  const layout = useStore((s) => s.layout)!;
  const byName = useMemo(() => new Map(snapshot.nodes.map((n) => [n.name, n])), [snapshot]);
  return (
    <group>
      {layout.islands.map((island) => (
        <Island key={island.node} island={island} node={byName.get(island.node)!} />
      ))}
    </group>
  );
}

function Island({ island, node }: { island: IslandLayout; node: NodeInfo }) {
  const snapshot = useStore((s) => s.snapshot)!;
  const theme = useStore((s) => s.theme);
  const pal = PALETTES[theme];
  const id = ids.node(node.name);
  const pick = usePick(id);
  const { active } = useFocus(id);
  const metrics = snapshot.metrics?.nodes?.[node.name] ?? null;
  const controlPlane = node.roles.includes("control-plane");
  const look = MACHINE_LOOK[machineClass(node)];
  const trim = !node.ready ? pal.rimNotReady : controlPlane ? "#ffcf6e" : active ? pal.rimHot : (look.trim ?? pal.rim);
  const mem = gpuMemGB(node.gpuModel);
  const gpuLabel = node.gpuModel?.replace("NVIDIA ", "").replace("GeForce ", "") ?? null;
  const reactorTop = node.capacity.gpus > 0 || node.gpuModel ? 2.6 + (mem / 128) * 3.2 : 0;

  return (
    <group position={island.position}>
      <group {...pick}>
        <Platform
          radius={island.radius * look.scale}
          trim={trim}
          active={active}
          segments={look.segments}
          height={look.height}
          pylons={look.segments <= 8}
          deckColor={node.ready ? undefined : pal.deckNotReady}
        />
      </group>

      {island.pads.map((pad) => (
        <Pad key={pad.ns} ns={pad.ns} x={pad.center[0] - island.position[0]} z={pad.center[2] - island.position[2]} r={pad.radius} />
      ))}

      {(node.capacity.gpus > 0 || node.gpuModel) && (
        <Reactor temp={metrics?.gpuTempC ?? null} util={metrics?.gpuUtilPct ?? null} memGB={mem} pick={pick} />
      )}
      {metrics && <Gauges radius={island.radius} metrics={metrics} pick={pick} />}
      {controlPlane && <Crown radius={island.radius} y={reactorTop + 5} />}

      {metrics?.cpuPct != null && (
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[island.radius * 0.9, island.radius * 0.925, 64, 1, 0, (Math.PI * 2 * Math.min(metrics.cpuPct, 100)) / 100]} />
          <meshBasicMaterial color={tempColor(30 + (metrics.cpuPct / 100) * 50)} toneMapped={false} transparent opacity={0.9} />
        </mesh>
      )}

      <Label
        position={[0, Math.max(reactorTop, 2) + 3.2, 0]}
        title={node.box}
        subtitle={[look.label, gpuLabel, controlPlane ? "control plane" : null, node.ready ? null : "NOT READY"].filter(Boolean).join(" · ")}
        accent={trim}
        size={1.25}
        focus={active}
        screenMin={15}
      />
    </group>
  );
}

function Pad({ ns, x, z, r }: { ns: string; x: number; z: number; r: number }) {
  const theme = useStore((s) => s.theme);
  const pal = PALETTES[theme];
  const nsId = `namespace:${ns}`;
  const pick = usePick(nsId);
  const { active } = useFocus(nsId);
  const c = nsColor(ns);
  return (
    <group position={[x, 0.03, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} {...pick} receiveShadow>
        <circleGeometry args={[r, 48]} />
        <meshStandardMaterial color={c} transparent opacity={active ? Math.min(pal.padOpacity + 0.3, 0.65) : pal.padOpacity} emissive={c} emissiveIntensity={active ? 0.5 : 0.08} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[r * 0.96, r, 48]} />
        <meshBasicMaterial color={c} toneMapped={false} transparent opacity={active ? 0.95 : 0.45} />
      </mesh>
    </group>
  );
}
