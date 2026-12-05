// Theme palettes + the neon accent set. Night is the deep-space sci-fi look
// (crisp metal, neon trims, bloom on emissives); day is a bright diorama.
// Colours above 1.0 intensity only come from emissive / toneMapped=false
// materials, so bloom stays selective.

export type Theme = "night" | "day";

export const NEON = {
  cyan: "#3ef0ff",
  magenta: "#ff3df2",
  violet: "#8b5cff",
  amber: "#ffb547",
  lime: "#a6ff4d",
  red: "#ff4d6d",
  blue: "#4d9fff",
  white: "#eaf6ff",
} as const;

/** One accent per GitOps station, used by islands, flows and the HUD alike. */
export const STATION_COLOR: Record<string, string> = {
  mac: "#d7e3ff",
  forgejo: "#ff8a3d",
  runner: NEON.amber,
  harbor: NEON.cyan,
  argocd: "#ff6b8b",
};

export interface Palette {
  bg: string;
  fogDensity: number;
  stars: boolean;
  ambient: number;
  keyIntensity: number;
  keyColor: string;
  fillColor: string;
  deck: string;
  deckTop: string;
  deckNotReady: string;
  rim: string;
  rimHot: string;
  rimNotReady: string;
  underglow: string;
  text: string;
  subtext: string;
  bloom: number;
  padOpacity: number;
}

export const PALETTES: Record<Theme, Palette> = {
  night: {
    bg: "#050913",
    fogDensity: 0.0021,
    stars: true,
    ambient: 0.3,
    keyIntensity: 1.25,
    keyColor: "#dbe8ff",
    fillColor: "#7f9cff",
    deck: "#1a2233",
    deckTop: "#232e44",
    deckNotReady: "#3a1622",
    rim: "#36b9ff",
    rimHot: "#bff2ff",
    rimNotReady: "#ff4d6d",
    underglow: "#1f7dff",
    text: "#e6f0ff",
    subtext: "#8ea6cc",
    bloom: 1.15,
    padOpacity: 0.16,
  },
  day: {
    bg: "#dfe8f3",
    fogDensity: 0.0016,
    stars: false,
    ambient: 0.85,
    keyIntensity: 1.6,
    keyColor: "#fff4e0",
    fillColor: "#bcd2ff",
    deck: "#c9d4e4",
    deckTop: "#eef2f8",
    deckNotReady: "#f3d9dd",
    rim: "#3d7dd8",
    rimHot: "#1e5fc4",
    rimNotReady: "#c0475a",
    underglow: "#9fb8dc",
    text: "#1d2b45",
    subtext: "#54688a",
    bloom: 0.35,
    padOpacity: 0.32,
  },
};

/** cool→hot color for temperature displays (°C, roughly 25..85). */
export function tempColor(c: number | null | undefined, fallback = "#39e6ff"): string {
  if (c == null) return fallback;
  const t = Math.min(1, Math.max(0, (c - 30) / 50));
  const h = 190 - t * 190; // cyan → red
  return `hsl(${h.toFixed(0)}, 90%, ${55 + t * 5}%)`;
}
