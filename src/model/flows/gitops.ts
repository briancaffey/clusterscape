// The GitOps flow as data: the real latest rollout turned into legs with world
// positions. Pure (layout + systems + snapshot in, legs out) so the scene,
// the tour and video capture all agree on what happens where.

import type { ClusterSnapshot } from "../types";
import { ids } from "../types";
import type { SceneLayout, Vec3 } from "../layout";
import { sysIds, type Rollout, type SystemsSnapshot } from "../systems";
import { repoSlot, sortApps, sortRepos, towerHeight, yardSlot } from "../layout/slots";

export type PacketKind = "commit" | "signal" | "image" | "sync";

export interface FlowLeg {
  id: "push" | "trigger" | "build" | "bump" | "detect" | "sync" | "pull";
  from: Vec3;
  to: Vec3;
  kind: PacketKind;
  color: string;
  lift: number; // arc height
  /** Entities involved, for highlights and the HUD. */
  focus: string[];
}

export interface GitOpsFlow {
  rollout: Rollout;
  legs: FlowLeg[];
  targetNode: string | null;
  targetNs: string | null;
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export function buildGitOpsFlow(
  layout: SceneLayout,
  systems: SystemsSnapshot,
  snap: ClusterSnapshot,
  pick: (r: Rollout[]) => Rollout | undefined = (r) => r.find((x) => x.commit && x.image && x.argo) ?? r[0],
): GitOpsFlow | null {
  const rollout = pick(systems.rollouts);
  if (!rollout) return null;
  const st = Object.fromEntries(layout.stations.map((s) => [s.id, s]));
  if (!st.mac || !st.forgejo || !st.runner || !st.harbor || !st.argocd) return null;

  const repos = sortRepos(systems.forge.repos);
  const towerTop = (name: string | null): Vec3 => {
    const i = Math.max(0, repos.findIndex((r) => r.name === name));
    const [x, z] = repoSlot(i, repos.length, st.forgejo.radius);
    return add(st.forgejo.position, [x, (repos[i] ? towerHeight(repos[i]) : 2) + 0.4, z]);
  };
  const apps = sortApps(systems.harbor.projects);
  const imageName = rollout.image?.repo.replace(/^apps\//, "") ?? null;
  const yardIdx = Math.max(0, apps.findIndex((r) => r.name === imageName));
  const yard = add(st.harbor.position, add(yardSlot(yardIdx), [0, 0.6, 0]));

  // where it lands: the namespace pad of the Argo app's destination
  const ns = rollout.argo?.namespace ?? null;
  let target: Vec3 = layout.center;
  let targetNode: string | null = null;
  for (const il of layout.islands) {
    const pad = il.pads.find((p) => p.ns === ns);
    if (pad) {
      target = add(pad.center, [0, 1, 0]);
      targetNode = il.node;
      break;
    }
  }

  const mac = add(st.mac.position, [0, 2.4, 0]);
  const runner = add(st.runner.position, [0, 3.4, 0]);
  const argo = add(st.argocd.position, [0, 6.7, 0]);
  const deployRepo = systems.forge.repos.find((r) => r.commits.some((c) => c.sha.startsWith(rollout.bump.sha)))?.name ?? "home-lab";
  const src = rollout.sourceRepo;
  const image = rollout.image ? sysIds.image("apps", imageName ?? "") : sysIds.station("harbor");
  const app = rollout.argo ? sysIds.app(rollout.argo.app) : sysIds.station("argocd");
  const nsId = ns ? `namespace:${ns}` : targetNode ? ids.node(targetNode) : sysIds.station("argocd");

  const legs: FlowLeg[] = [
    { id: "push", from: mac, to: towerTop(src), kind: "commit", color: "#d7e3ff", lift: 9, focus: [sysIds.station("mac"), sysIds.repo(src ?? "")] },
    { id: "trigger", from: towerTop(src), to: runner, kind: "signal", color: "#ff8a3d", lift: 6, focus: [sysIds.repo(src ?? ""), sysIds.station("runner")] },
    { id: "build", from: runner, to: yard, kind: "image", color: "#3ef0ff", lift: 7, focus: [sysIds.station("runner"), image] },
    { id: "bump", from: runner, to: towerTop(deployRepo), kind: "commit", color: "#ffb547", lift: 10, focus: [sysIds.station("runner"), sysIds.repo(deployRepo)] },
    { id: "detect", from: towerTop(deployRepo), to: argo, kind: "signal", color: "#ff6b8b", lift: 12, focus: [sysIds.repo(deployRepo), app] },
    { id: "sync", from: argo, to: target, kind: "sync", color: "#ff6b8b", lift: 16, focus: [app, nsId] },
    { id: "pull", from: yard, to: target, kind: "image", color: "#3ef0ff", lift: 18, focus: [image, nsId] },
  ];
  return { rollout, legs, targetNode, targetNs: ns };
}
