// Where each machine's island floats. The control plane sits at the center;
// every other node is on a ring around it, grouped by subnet so the wired
// 192.168.4.x boxes, the main 192.168.5.x LAN and the 192.168.6.x machines
// read as neighbourhoods. Angular slots are proportional to island size and
// the ring radius is solved so neighbours never overlap (chord >= r_i + r_j + gap).

import type { ClusterSnapshot, NodeInfo } from "../types";
import { machineClass, MACHINE_LOOK } from "../hardware";
import type { Vec3, ZoneLayout } from "./types";

export const ISLAND_GAP = 9;

export interface PlacedIsland {
  node: NodeInfo;
  position: Vec3;
  radius: number;
  angle: number | null; // null for the center island
}

export const subnetOf = (n: NodeInfo) => n.internalIP.split(".").slice(0, 3).join(".") || "unknown";

export function islandRadius(snap: ClusterSnapshot, node: NodeInfo): number {
  const pods = snap.pods.filter((p) => p.node === node.name).length;
  return Math.max(7, 4 + Math.sqrt(pods) * 1.9);
}

/** Front of the scene: the direction the default isometric camera looks from. */
export const FRONT = Math.PI / 4;

export function placeArchipelago(snap: ClusterSnapshot): {
  islands: PlacedIsland[];
  ringRadius: number;
  extent: number;
  zones: ZoneLayout[];
} {
  const nodes = [...snap.nodes];
  const center = nodes.find((n) => n.roles.includes("control-plane")) ?? nodes[0];
  const ring = nodes
    .filter((n) => n !== center)
    .sort((a, b) => subnetOf(a).localeCompare(subnetOf(b)) || a.name.localeCompare(b.name));

  // spacing uses each island's real footprint (the DGX's square hull is wider)
  const foot = (n: NodeInfo) => islandRadius(snap, n) * MACHINE_LOOK[machineClass(n)].scale;
  const rC = foot(center);
  const radii = ring.map(foot);
  const weights = radii.map((r) => r + ISLAND_GAP / 2);
  const total = weights.reduce((a, b) => a + b, 0);
  const slots = weights.map((w) => (w / total) * Math.PI * 2);

  // smallest ring radius that keeps every neighbour pair (and the center) apart
  let R = rC + Math.max(0, ...radii) + ISLAND_GAP;
  for (let i = 0; i < ring.length && ring.length > 1; i++) {
    const j = (i + 1) % ring.length;
    const dTheta = (slots[i] + slots[j]) / 2;
    const need = (radii[i] + radii[j] + ISLAND_GAP) / (2 * Math.sin(Math.min(dTheta, Math.PI) / 2));
    R = Math.max(R, need);
  }

  // start angle: put the gap between the last and first subnet group at the back
  let theta = FRONT + Math.PI - slots[0] / 2;
  const islands: PlacedIsland[] = [{ node: center, position: [0, 0, 0], radius: islandRadius(snap, center), angle: null }];
  const zoneMap = new Map<string, ZoneLayout>();
  ring.forEach((node, i) => {
    const a = theta + slots[i] / 2;
    theta += slots[i];
    const lower = node.arch === "arm64" ? -2.5 : 0; // spark: a little lower, its own world
    islands.push({ node, position: [Math.cos(a) * R, lower, Math.sin(a) * R], radius: islandRadius(snap, node), angle: a });
    const sn = subnetOf(node);
    const z = zoneMap.get(sn) ?? { subnet: sn, nodes: [], arc: [a, a] as [number, number], radius: R };
    z.nodes.push(node.name);
    z.arc = [Math.min(z.arc[0], a - slots[i] / 2), Math.max(z.arc[1], a + slots[i] / 2)];
    zoneMap.set(sn, z);
  });
  // the control plane's subnet zone includes the center island
  const cz = zoneMap.get(subnetOf(center));
  if (cz) cz.nodes.unshift(center.name);

  const extent = Math.max(rC, ...islands.map((il) => Math.hypot(il.position[0], il.position[2]) + foot(il.node)));
  return { islands, ringRadius: R, extent, zones: [...zoneMap.values()] };
}
