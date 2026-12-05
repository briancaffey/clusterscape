// The GitOps district: the systems a code change travels through, laid out in
// front of the archipelago in the order a change visits them, left to right
// as seen from the default camera:  Mac → Forgejo → runner → Harbor → Argo CD.
// Stations float a little higher than the islands and are tethered to the
// node whose pods actually run them, so the picture never lies about where
// things live.

import type { ClusterSnapshot } from "../types";
import { FRONT } from "./archipelago";
import type { StationLayout, Vec3 } from "./types";

const STATIONS: { id: StationLayout["id"]; radius: number; ns: string | null; podHint?: string }[] = [
  { id: "mac", radius: 4.2, ns: null },
  { id: "forgejo", radius: 7, ns: "forgejo", podHint: "forgejo" },
  { id: "runner", radius: 4.6, ns: "forgejo", podHint: "runner" },
  { id: "harbor", radius: 8.5, ns: "harbor", podHint: "core" },
  { id: "argocd", radius: 6.2, ns: "argocd", podHint: "server" },
];

const GAP = 7;

export function layoutDistrict(snap: ClusterSnapshot, extent: number): StationLayout[] {
  // arc radius: in front of the archipelago with breathing room
  const R = extent + 30;
  const arcLen = STATIONS.reduce((a, s) => a + s.radius * 2, 0) + GAP * (STATIONS.length - 1);
  const span = arcLen / R;
  let theta = FRONT + span / 2; // screen-left end
  return STATIONS.map((s) => {
    const a = theta - s.radius / R;
    theta -= (s.radius * 2 + GAP) / R;
    const position: Vec3 = [Math.cos(a) * R, s.id === "mac" ? 1 : 3, Math.sin(a) * R];
    const hostPod =
      s.ns == null
        ? null
        : (snap.pods.find((p) => p.ns === s.ns && s.podHint && p.name.includes(s.podHint) && p.node) ??
          snap.pods.find((p) => p.ns === s.ns && p.node));
    return { id: s.id, position, radius: s.radius, hostNode: hostPod?.node ?? null };
  });
}
