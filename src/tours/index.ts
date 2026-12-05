"use client";

import { useMemo } from "react";
import { useStore } from "@/state/store";
import { gitopsTour } from "./gitops";
import type { Tour, TourStep } from "./types";

export const TOURS: Tour[] = [gitopsTour];
export const tourById = (id: string) => TOURS.find((t) => t.id === id) ?? null;

/** The active tour's steps, rebuilt when the data changes. */
export function useTourSteps(): { tour: Tour | null; steps: TourStep[] } {
  const t = useStore((s) => s.tour);
  const layout = useStore((s) => s.layout);
  const systems = useStore((s) => s.systems);
  const snapshot = useStore((s) => s.snapshot);
  return useMemo(() => {
    const tour = t ? tourById(t.id) : null;
    if (!tour || !layout || !snapshot) return { tour, steps: [] };
    return { tour, steps: tour.build({ layout, systems, snapshot }) };
  }, [t?.id, layout, systems, snapshot]); // eslint-disable-line react-hooks/exhaustive-deps
}
