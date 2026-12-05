// Things that hang off the islands: service rings above their pods, ingress
// portals on a gateway arc behind the archipelago (the front is the GitOps
// district), and volume slabs docked at the rim of the node they're pinned to.

import type { ClusterSnapshot } from "../types";
import { ids } from "../types";
import { FRONT } from "./archipelago";
import type { IslandLayout, Placement, Vec3 } from "./types";

export function layoutServices(snap: ClusterSnapshot, placements: Map<string, Placement>) {
  const selectEdges = snap.edges.filter((e) => e.type === "selects");
  for (const svc of snap.services) {
    const sid = ids.service(svc.ns, svc.name);
    const podPos = selectEdges
      .filter((e) => e.from === sid)
      .map((e) => placements.get(e.to)?.position)
      .filter((p): p is Vec3 => !!p);
    if (podPos.length === 0) continue;
    const c = podPos.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]).map((v) => v / podPos.length);
    placements.set(sid, { position: [c[0], c[1] + 3.4, c[2]], scale: 1 });
  }
}

export function layoutIngresses(snap: ClusterSnapshot, extent: number, placements: Map<string, Placement>) {
  const routed = snap.ingresses
    .filter((i) => i.className !== "tailscale")
    .sort((a, b) => (a.hosts[0] ?? a.name).localeCompare(b.hosts[0] ?? b.name));
  const arcR = extent + 10;
  const span = Math.min(Math.PI * 1.1, (routed.length * 2.4) / arcR);
  const back = FRONT + Math.PI;
  routed.forEach((ing, i) => {
    const t = routed.length === 1 ? 0.5 : i / (routed.length - 1);
    const a = back - span / 2 + t * span;
    placements.set(ids.ingress(ing.ns, ing.name), {
      position: [Math.cos(a) * arcR, 5.5, Math.sin(a) * arcR],
      scale: 1,
    });
  });
}

export function layoutVolumes(snap: ClusterSnapshot, islands: IslandLayout[], placements: Map<string, Placement>) {
  const pinned = snap.edges.filter((e) => e.type === "pinned-to");
  const perNode = new Map<string, number>();
  for (const c of snap.pvcs) {
    const cid = ids.pvc(c.ns, c.name);
    const nodeId = pinned.find((e) => e.from === cid)?.to;
    const island = islands.find((il) => nodeId === ids.node(il.node));
    if (!island) continue;
    const n = perNode.get(island.node) ?? 0;
    perNode.set(island.node, n + 1);
    // dock on the side facing away from the center, fanned out
    const outward = Math.atan2(island.position[2], island.position[0]);
    const a = (island.position[0] === 0 && island.position[2] === 0 ? FRONT + Math.PI : outward) + (n - 6) * 0.22;
    placements.set(cid, {
      position: [
        island.position[0] + Math.cos(a) * (island.radius + 1.8),
        island.position[1] - 0.6,
        island.position[2] + Math.sin(a) * (island.radius + 1.8),
      ],
      scale: Math.max(0.7, Math.log10(Math.max(c.capacityBytes, 1e9) / 1e9) * 0.8 + 0.7),
    });
  }
}
