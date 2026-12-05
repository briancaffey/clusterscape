"use client";

import { create } from "zustand";
import type { ClusterSnapshot, LogoManifest } from "@/model/types";
import type { SystemsSnapshot } from "@/model/systems";
import { layoutScene, type SceneLayout } from "@/model/layout";
import type { Theme } from "@/scene/palette";

export type CameraMode = "iso" | "fps" | "tp" | "tour";
export type DataMode = "static" | "live";

export interface TourState {
  id: string;
  step: number;
  playing: boolean; // auto-advance
}

interface Store {
  snapshot: ClusterSnapshot | null;
  systems: SystemsSnapshot | null;
  layout: SceneLayout | null;
  logos: LogoManifest | null;
  hovered: string | null; // entity id
  selected: string | null;
  /** Entities a tour step (or a search) wants the eye on. */
  highlight: string[];
  tour: TourState | null;
  /** Which leg of which flow is playing (tours drive this; null = ambient). */
  flow: { name: string; leg: string | null } | null;
  /** Capture mode: no UI chrome, deterministic clock (video export). */
  capture: boolean;
  cameraMode: CameraMode;
  theme: Theme;
  pointerLocked: boolean;
  dataMode: DataMode;
  showWelcome: boolean;
  setSnapshot: (s: ClusterSnapshot) => void;
  setSystems: (s: SystemsSnapshot | null) => void;
  setLogos: (m: LogoManifest) => void;
  setHovered: (id: string | null) => void;
  setSelected: (id: string | null) => void;
  setHighlight: (ids: string[]) => void;
  setTour: (t: TourState | null) => void;
  setFlow: (f: { name: string; leg: string | null } | null) => void;
  setCapture: (v: boolean) => void;
  setCameraMode: (m: CameraMode) => void;
  setTheme: (t: Theme) => void;
  setPointerLocked: (v: boolean) => void;
  setDataMode: (m: DataMode) => void;
  setShowWelcome: (v: boolean) => void;
}

export const useStore = create<Store>((set) => ({
  snapshot: null,
  systems: null,
  layout: null,
  logos: null,
  hovered: null,
  selected: null,
  highlight: [],
  tour: null,
  flow: null,
  capture: false,
  cameraMode: "iso",
  theme: "night",
  pointerLocked: false,
  dataMode: "static",
  showWelcome: false,
  setSnapshot: (snapshot) => set({ snapshot, layout: layoutScene(snapshot) }),
  setSystems: (systems) => set({ systems }),
  setLogos: (logos) => set({ logos }),
  setHovered: (hovered) => set({ hovered }),
  setSelected: (selected) => set({ selected }),
  setHighlight: (highlight) => set({ highlight }),
  setTour: (tour) =>
    set((s) => ({
      tour,
      cameraMode: tour ? "tour" : s.cameraMode === "tour" ? "iso" : s.cameraMode,
      highlight: tour ? s.highlight : [],
      flow: tour ? s.flow : null,
    })),
  setFlow: (flow) => set({ flow }),
  setCapture: (capture) => set({ capture }),
  setCameraMode: (cameraMode) => set({ cameraMode, selected: null, hovered: null }),
  setTheme: (theme) => set({ theme }),
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
  setDataMode: (dataMode) => set({ dataMode }),
  setShowWelcome: (showWelcome) => set({ showWelcome }),
}));

/** Stable, tasteful namespace hues (golden-ratio walk around the wheel). */
export function nsColor(ns: string): string {
  let h = 0;
  for (let i = 0; i < ns.length; i++) h = (h * 31 + ns.charCodeAt(i)) >>> 0;
  const hue = ((h % 360) * 0.618033 * 360) % 360;
  return `hsl(${hue.toFixed(0)}, 62%, 62%)`;
}
