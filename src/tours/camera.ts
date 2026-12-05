// Camera framing helpers for tours: look at a set of points from a chosen
// compass direction, far enough back that all of them fit the frame.

import type { Vec3 } from "@/model/layout";
import { centroid } from "@/model/positions";
import { FRONT } from "@/model/layout";
import type { CameraPose } from "./types";

export function frame(
  points: Vec3[],
  opts: { azimuth?: number; elevation?: number; padding?: number; minDist?: number; fov?: number; lift?: number } = {},
): CameraPose {
  const { azimuth = FRONT, elevation = 0.62, padding = 1.35, minDist = 14, fov = 42, lift = 0 } = opts;
  const c = centroid(points);
  const radius = Math.max(4, ...points.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
  const dist = Math.max(minDist, (radius * padding) / Math.tan(((fov / 2) * Math.PI) / 180));
  const target: Vec3 = [c[0], c[1] + lift, c[2]];
  return {
    target,
    position: [
      target[0] + Math.cos(azimuth) * Math.cos(elevation) * dist,
      target[1] + Math.sin(elevation) * dist,
      target[2] + Math.sin(azimuth) * Math.cos(elevation) * dist,
    ],
    fov,
  };
}

/** Human durations: 47 s, 11 min 52 s, 2 h 5 min. */
export function dur(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "—";
  const s = Math.round(ms / 1000);
  if (s < 90) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 90) return `${m} min ${s % 60 ? `${s % 60} s` : ""}`.trim();
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

export const clock = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—";

export const bytes = (b: number | null | undefined) =>
  b == null ? "—" : b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.round(b / 1e6)} MB`;
