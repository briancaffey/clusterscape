"use client";

// The GitOps district: Mac → Forgejo → runner → Harbor → Argo CD, plus a thin
// tether from each station down to the island whose pods actually run it
// (Forgejo, the runner, Harbor and Argo CD all live on a2 today).

import { useMemo } from "react";
import { QuadraticBezierLine } from "@react-three/drei";
import { useStore } from "@/state/store";
import { ids } from "@/model/types";
import type { StationLayout } from "@/model/layout";
import { STATION_COLOR } from "../palette";
import { Workstation } from "./Workstation";
import { Forge } from "./Forge";
import { Runner } from "./Runner";
import { HarborPort } from "./HarborPort";
import { ArgoTower } from "./ArgoTower";

const VIEW: Record<StationLayout["id"], (p: { station: StationLayout }) => React.JSX.Element> = {
  mac: Workstation,
  forgejo: Forge,
  runner: Runner,
  harbor: HarborPort,
  argocd: ArgoTower,
};

export function District() {
  const layout = useStore((s) => s.layout);
  if (!layout) return null;
  return (
    <group>
      {layout.stations.map((s) => {
        const View = VIEW[s.id];
        return <View key={s.id} station={s} />;
      })}
      <Tethers stations={layout.stations} />
    </group>
  );
}

function Tethers({ stations }: { stations: StationLayout[] }) {
  const layout = useStore((s) => s.layout)!;
  const lines = useMemo(
    () =>
      stations
        .filter((s) => s.hostNode)
        .map((s) => {
          const host = layout.placements.get(ids.node(s.hostNode!));
          if (!host) return null;
          const from: [number, number, number] = [s.position[0], s.position[1] - 2.6, s.position[2]];
          const to: [number, number, number] = [host.position[0], host.position[1] - 2.8, host.position[2]];
          const mid: [number, number, number] = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 9, (from[2] + to[2]) / 2];
          return { id: s.id, from, to, mid };
        })
        .filter((x): x is NonNullable<typeof x> => !!x),
    [stations, layout],
  );
  return (
    <group>
      {lines.map((l) => (
        <QuadraticBezierLine key={l.id} start={l.from} end={l.to} mid={l.mid} color={STATION_COLOR[l.id]} lineWidth={1.2} dashed dashSize={0.5} gapSize={0.9} transparent opacity={0.22} />
      ))}
    </group>
  );
}
