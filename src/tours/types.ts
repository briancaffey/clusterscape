// Guided tours are data. A tour builds its steps from the live state (so
// captions quote real commits, run times and image sizes), and each step is
// everything the scene needs to tell that part of the story.

import type { ClusterSnapshot } from "@/model/types";
import type { SceneLayout, Vec3 } from "@/model/layout";
import type { SystemsSnapshot } from "@/model/systems";

export interface CameraPose {
  position: Vec3;
  target: Vec3;
  fov?: number;
}

export interface TourStep {
  id: string;
  title: string;
  body: string;
  /** small facts shown as chips under the body (time, size, status…) */
  facts?: string[];
  camera: CameraPose;
  highlight: string[];
  /** a flow leg to play during this step, e.g. { name: "gitops", leg: "push" } */
  flow?: { name: string; leg: string | null };
  /** seconds before auto-advancing when playing */
  dwell: number;
}

export interface TourContext {
  layout: SceneLayout;
  systems: SystemsSnapshot | null;
  snapshot: ClusterSnapshot;
}

export interface Tour {
  id: string;
  title: string;
  blurb: string;
  build: (ctx: TourContext) => TourStep[];
}
