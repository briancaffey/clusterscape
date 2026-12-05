// What kind of machine a node is, from what the snapshot knows. Drives the
// island's silhouette so different hardware reads differently at a glance.

import type { NodeInfo } from "./types";

export type MachineClass = "desktop-gpu" | "dgx" | "laptop-gpu" | "laptop";

export function machineClass(n: NodeInfo): MachineClass {
  if (n.arch === "arm64" || /GB10|DGX/i.test(n.gpuModel ?? "")) return "dgx";
  if (/laptop/i.test(n.gpuModel ?? "")) return "laptop-gpu";
  if (!n.gpuModel && n.capacity.gpus === 0) return "laptop"; // the CPU-only ThinkPads
  return "desktop-gpu";
}

export const MACHINE_LOOK: Record<MachineClass, { segments: number; height: number; trim: string | null; scale: number; label: string }> = {
  // hex hull: the GPU towers (a1, a2, a3)
  "desktop-gpu": { segments: 6, height: 2.4, trim: null, scale: 1, label: "GPU workstation" },
  // square, NVIDIA green: the DGX Spark (inscribed square must still hold the pads)
  dgx: { segments: 4, height: 2.8, trim: "#76b900", scale: 1.34, label: "DGX Spark" },
  // thin discs: laptops
  "laptop-gpu": { segments: 40, height: 1.1, trim: "#8b5cff", scale: 1, label: "GPU laptop" },
  laptop: { segments: 40, height: 1.0, trim: "#5ab0ff", scale: 1, label: "CPU laptop" },
};
