// Things that hang off the islands: service rings above their pods (shown in
// context), the ingress gateway structures behind the archipelago, and one
// storage stack per island for its local-path volumes.

import type { ClusterSnapshot } from "../types";
import { ids } from "../types";
import { FRONT } from "./archipelago";
import type { GatewayLayout, IslandLayout, Placement, Vec3 } from "./types";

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

/**
 * Ingresses live on two structures behind the archipelago instead of 70-odd
 * loose rings: the Traefik arch (every LAN `*.lan` host is a lit slot on its
 * face, like a departures board) and a tailnet relay mast beside it. Each
 * ingress still gets its own placement so beams/beacons/hover work per host.
 */
export function layoutIngresses(snap: ClusterSnapshot, extent: number, placements: Map<string, Placement>): GatewayLayout[] {
  const byHost = (a: { hosts: string[]; name: string }, b: { hosts: string[]; name: string }) =>
    (a.hosts[0] ?? a.name).localeCompare(b.hosts[0] ?? b.name);
  const lan = snap.ingresses.filter((i) => i.className !== "tailscale").sort(byHost);
  const tail = snap.ingresses.filter((i) => i.className === "tailscale").sort(byHost);
  const B = FRONT + Math.PI; // the back of the scene
  const R = extent + 16;
  const t: Vec3 = [-Math.sin(B), 0, Math.cos(B)]; // tangent (left→right as seen from the centre)
  const rotationY = Math.atan2(-Math.cos(B), -Math.sin(B));
  const pitch = 1.3;
  const out: GatewayLayout[] = [];

  const board = (items: typeof lan, cols: number, base: Vec3, lift: number) => {
    const rows = Math.ceil(items.length / cols);
    items.forEach((ing, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const off = (col - (cols - 1) / 2) * pitch;
      placements.set(ids.ingress(ing.ns, ing.name), {
        position: [base[0] + t[0] * off, lift + (rows - 1 - row) * pitch, base[2] + t[2] * off],
        scale: 1,
      });
    });
    return { width: cols * pitch + 2, height: lift + rows * pitch + 1 };
  };

  const lanCols = Math.max(4, Math.ceil(Math.sqrt(lan.length * 2.2)));
  const gate: Vec3 = [Math.cos(B) * R, 0, Math.sin(B) * R];
  const g = board(lan, lanCols, gate, 3.2);
  out.push({ id: "traefik", position: gate, rotationY, width: g.width, height: g.height, count: lan.length });

  if (tail.length) {
    const side = g.width / 2 + 7;
    const mast: Vec3 = [gate[0] + t[0] * side, 0, gate[2] + t[2] * side];
    const m = board(tail, 2, mast, 2.6);
    out.push({ id: "tailnet", position: mast, rotationY, width: m.width, height: m.height, count: tail.length });
  }
  return out;
}

/** Disk thickness and spacing in a storage stack (shared with the renderer). */
export const DISK = { thick: 0.26, gap: 0.08 };

/**
 * Volumes are local-path disks pinned to one node, so each island gets ONE
 * storage stack docked on its outward rim (the side facing away from the
 * centre): a column of disks, one per PVC, radius by capacity (log), biggest
 * at the bottom. Replaces a fan of identical slabs.
 */
export function layoutVolumes(snap: ClusterSnapshot, islands: IslandLayout[], placements: Map<string, Placement>) {
  const pinned = new Map(snap.edges.filter((e) => e.type === "pinned-to").map((e) => [e.from, e.to]));
  for (const island of islands) {
    const mine = snap.pvcs
      .filter((c) => pinned.get(ids.pvc(c.ns, c.name)) === ids.node(island.node))
      .sort((a, b) => b.capacityBytes - a.capacityBytes);
    if (mine.length === 0) continue;
    const atCenter = island.position[0] === 0 && island.position[2] === 0;
    const a = atCenter ? FRONT + Math.PI * 0.75 : Math.atan2(island.position[2], island.position[0]);
    const base: Vec3 = [
      island.position[0] + Math.cos(a) * (island.radius + 3.2),
      island.position[1] - 2.2,
      island.position[2] + Math.sin(a) * (island.radius + 3.2),
    ];
    mine.forEach((c, k) => {
      const gb = Math.max(c.capacityBytes, 1e9) / 1e9;
      placements.set(ids.pvc(c.ns, c.name), {
        position: [base[0], base[1] + k * (DISK.thick + DISK.gap), base[2]],
        scale: 0.55 + Math.min(1.1, Math.log10(gb) * 0.45),
      });
    });
  }
}
