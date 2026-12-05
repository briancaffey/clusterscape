// Positions *inside* GitOps stations (repo towers on Forgejo, containers in
// Harbor's yard). Pure geometry, shared by the station views and the flows so
// a packet lands exactly on the tower or container the scene draws.

import type { ForgeRepo, HarborRepo } from "../systems";
import type { Vec3 } from "./types";

/** Skyline order (busiest first). */
export const sortRepos = (repos: ForgeRepo[]) =>
  [...repos].sort((a, b) => b.commits14d - a.commits14d || a.name.localeCompare(b.name));

export const towerHeight = (r: ForgeRepo) => 0.6 + Math.log2(1 + r.commits14d) * 0.85;

/** Grid slot (x, z) for repo i of n on a deck of radius R. */
export function repoSlot(i: number, n: number, R: number): [number, number] {
  const cols = Math.ceil(Math.sqrt(n));
  const pitch = Math.min(2.2, (R * 1.35) / cols);
  const row = Math.floor(i / cols);
  const col = i % cols;
  return [(col - (cols - 1) / 2) * pitch, (row - (Math.ceil(n / cols) - 1) / 2) * pitch];
}

/** Yard order of Harbor's `apps` project. */
export const sortApps = (projects: { name: string; repos: HarborRepo[] }[]) =>
  [...(projects.find((p) => p.name === "apps")?.repos ?? [])].sort((a, b) => a.name.localeCompare(b.name));

/** Yard slot for app image i. */
export function yardSlot(i: number): Vec3 {
  const perRow = 4;
  const row = Math.floor(i / perRow) % 3;
  const col = i % perRow;
  const tier = Math.floor(i / (perRow * 3));
  return [(col - 1.5) * 2.9 - 1.2, 0.45 + tier * 0.9, (row - 1) * 1.6 - 0.6];
}
