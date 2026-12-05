// Namespace pads on an island (phyllotaxis) and pods spiralled inside each pad.

import type { ClusterSnapshot } from "../types";
import { ids } from "../types";
import type { PadLayout, Placement, Vec3 } from "./types";

const GOLDEN = 2.399963;

export function layoutPads(
  snap: ClusterSnapshot,
  node: string,
  position: Vec3,
  radius: number,
  placements: Map<string, Placement>,
): PadLayout[] {
  const podsHere = snap.pods.filter((p) => p.node === node);
  const nss = [...new Set(podsHere.map((p) => p.ns))].sort();
  const pads: PadLayout[] = [];
  nss.forEach((ns, j) => {
    const nsPods = podsHere.filter((p) => p.ns === ns).sort((x, y) => x.name.localeCompare(y.name));
    const padR = Math.max(1.2, Math.sqrt(nsPods.length) * 0.95);
    const a = j * GOLDEN;
    const r = nss.length === 1 ? 0 : (radius - padR - 1.4) * Math.sqrt((j + 0.6) / nss.length);
    const center: Vec3 = [position[0] + Math.cos(a) * r, position[1], position[2] + Math.sin(a) * r];
    pads.push({ ns, center, radius: padR });
    nsPods.forEach((p, k) => {
      const pa = k * GOLDEN;
      const pr = padR * 0.78 * Math.sqrt((k + 0.5) / Math.max(nsPods.length, 1));
      placements.set(ids.pod(p.ns, p.name), {
        position: [center[0] + Math.cos(pa) * pr, center[1] + 0.55, center[2] + Math.sin(pa) * pr],
        scale: 1,
      });
    });
  });
  return pads;
}
