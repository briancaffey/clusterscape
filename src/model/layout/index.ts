// Deterministic 3D layout: snapshot -> positions. Pure function of the
// snapshot so a given cluster state always renders the same scene (and live
// changes can tween between two layout results).
//
//   archipelago.ts  machines as islands: control plane centered, ring by subnet
//   pads.ts         namespace pads + pod spirals on each island
//   attachments.ts  service rings, ingress gateway arc, volume slabs
//   district.ts     the GitOps district in front (Mac → Forgejo → runner → Harbor → Argo)

import type { ClusterSnapshot } from "../types";
import { ids } from "../types";
import { placeArchipelago } from "./archipelago";
import { layoutPads } from "./pads";
import { layoutIngresses, layoutServices, layoutVolumes } from "./attachments";
import { layoutDistrict } from "./district";
import type { IslandLayout, Placement, SceneLayout } from "./types";

export type * from "./types";
export { FRONT, subnetOf } from "./archipelago";

export function layoutScene(snap: ClusterSnapshot): SceneLayout {
  const placements = new Map<string, Placement>();
  const { islands: placed, ringRadius, extent, zones } = placeArchipelago(snap);

  const islands: IslandLayout[] = placed.map(({ node, position, radius }) => {
    placements.set(ids.node(node.name), { position, scale: radius });
    return { node: node.name, position, radius, pads: layoutPads(snap, node.name, position, radius, placements) };
  });

  layoutServices(snap, placements);
  const gateways = layoutIngresses(snap, extent, placements);
  layoutVolumes(snap, islands, placements);
  const stations = layoutDistrict(snap, extent);
  for (const s of stations) placements.set(`sys:${s.id}`, { position: s.position, scale: s.radius });

  return { islands, placements, center: [0, 0, 0], ringRadius, extent, zones, stations, gateways };
}
