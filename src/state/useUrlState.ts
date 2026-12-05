"use client";

// Deep links: ?tour=gitops&step=2&play=1 starts a tour (shareable, and the
// way video capture drives the scene); &capture=1 hides UI chrome.

import { useEffect, useRef } from "react";
import { useStore } from "./store";

export function useUrlState() {
  const setTour = useStore((s) => s.setTour);
  const setCapture = useStore((s) => s.setCapture);
  const setShowWelcome = useStore((s) => s.setShowWelcome);
  const ready = useStore((s) => !!s.snapshot);
  const tour = useStore((s) => s.tour);
  // read the params once, before anything rewrites the URL
  const initial = useRef<URLSearchParams | null>(null);
  if (initial.current === null && typeof window !== "undefined") initial.current = new URLSearchParams(window.location.search);
  const applied = useRef(false);

  useEffect(() => {
    if (!ready || applied.current || !initial.current) return;
    applied.current = true;
    const q = initial.current;
    if (q.get("capture") === "1") setCapture(true);
    const id = q.get("tour");
    if (id) {
      setShowWelcome(false);
      setTour({ id, step: Number(q.get("step") ?? 0), playing: q.get("play") === "1" });
    }
  }, [ready, setCapture, setShowWelcome, setTour]);

  // keep the URL in sync while touring (copy-paste a moment of a tour)
  useEffect(() => {
    if (!applied.current) return;
    const q = new URLSearchParams(window.location.search);
    if (tour) {
      q.set("tour", tour.id);
      q.set("step", String(tour.step));
    } else {
      ["tour", "step", "play"].forEach((k) => q.delete(k));
    }
    const s = q.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${s ? `?${s}` : ""}`);
  }, [tour]);
}
