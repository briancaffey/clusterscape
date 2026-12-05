// Entity id → world position, for anything the scene draws: nodes, pods,
// namespaces (pad centre), GitOps stations, repo towers, Harbor containers,
// Argo apps. Tours, beacons and the search palette all go through this.

import type { SceneLayout, Vec3 } from "./layout";
import type { SystemsSnapshot } from "./systems";
import { repoSlot, sortApps, sortRepos, towerHeight, yardSlot } from "./layout/slots";

export function resolvePosition(id: string, layout: SceneLayout, systems: SystemsSnapshot | null): Vec3 | null {
  const direct = layout.placements.get(id);
  if (direct) return direct.position;
  const [kind, rest] = [id.slice(0, id.indexOf(":")), id.slice(id.indexOf(":") + 1)];
  const st = (sid: string) => layout.stations.find((s) => s.id === sid);
  if (kind === "namespace") {
    for (const il of layout.islands) {
      const pad = il.pads.find((p) => p.ns === rest);
      if (pad) return pad.center;
    }
    return null;
  }
  if (kind === "repo" && systems) {
    const forge = st("forgejo");
    const repos = sortRepos(systems.forge.repos);
    const i = repos.findIndex((r) => r.name === rest);
    if (!forge || i < 0) return forge?.position ?? null;
    const [x, z] = repoSlot(i, repos.length, forge.radius);
    return [forge.position[0] + x, forge.position[1] + towerHeight(repos[i]), forge.position[2] + z];
  }
  if (kind === "image" && systems) {
    const harbor = st("harbor");
    const name = rest.split("/").slice(1).join("/");
    const i = sortApps(systems.harbor.projects).findIndex((r) => r.name === name);
    if (!harbor) return null;
    if (i < 0) return harbor.position;
    const s = yardSlot(i);
    return [harbor.position[0] + s[0], harbor.position[1] + s[1], harbor.position[2] + s[2]];
  }
  if (kind === "app") {
    const argo = st("argocd");
    return argo ? [argo.position[0], argo.position[1] + 3, argo.position[2]] : null;
  }
  return null;
}

export const centroid = (pts: Vec3[]): Vec3 =>
  pts.length === 0
    ? [0, 0, 0]
    : (pts.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]).map((v) => v / pts.length) as Vec3);
