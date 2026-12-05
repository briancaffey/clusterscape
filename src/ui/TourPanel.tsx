"use client";

// Guided tours UI: a launcher when idle; while touring, a cinematic caption
// card (step title, body, fact chips, progress, controls) plus the director
// that pushes each step's highlights and flow leg into the scene.
// Keys: ← / → step · space play/pause · esc exit.

import { useEffect } from "react";
import { useStore } from "@/state/store";
import { TOURS, useTourSteps } from "@/tours";

export function TourPanel() {
  const tourState = useStore((s) => s.tour);
  const capture = useStore((s) => s.capture);
  const setTour = useStore((s) => s.setTour);
  const setHighlight = useStore((s) => s.setHighlight);
  const setFlow = useStore((s) => s.setFlow);
  const setSelected = useStore((s) => s.setSelected);
  const snapshot = useStore((s) => s.snapshot);
  const { tour, steps } = useTourSteps();
  const idx = Math.min(tourState?.step ?? 0, Math.max(steps.length - 1, 0));
  const step = steps[idx];

  // director: apply the step to the scene
  useEffect(() => {
    if (!tourState || !step) return;
    setSelected(null);
    setHighlight(step.highlight);
    setFlow(step.flow ?? { name: "gitops", leg: null });
  }, [tourState?.id, idx, step, setHighlight, setFlow, setSelected]); // eslint-disable-line react-hooks/exhaustive-deps

  // autoplay
  useEffect(() => {
    if (!tourState?.playing || !step) return;
    const t = setTimeout(() => {
      if (idx < steps.length - 1) setTour({ ...tourState, step: idx + 1 });
      else setTour({ ...tourState, playing: false });
    }, step.dwell * 1000);
    return () => clearTimeout(t);
  }, [tourState, idx, step, steps.length, setTour]);

  // keyboard
  useEffect(() => {
    if (!tourState) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setTour({ ...tourState, step: Math.min(idx + 1, steps.length - 1), playing: false });
      if (e.key === "ArrowLeft") setTour({ ...tourState, step: Math.max(idx - 1, 0), playing: false });
      if (e.key === " ") (e.preventDefault(), setTour({ ...tourState, playing: !tourState.playing }));
      if (e.key === "Escape") setTour(null);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [tourState, idx, steps.length, setTour]);

  if (!snapshot) return null;

  if (!tourState) {
    if (capture) return null;
    return (
      <div className="hud tour-launcher">
        <span className="tour-kicker">guided tours</span>
        {TOURS.map((t) => (
          <button key={t.id} onClick={() => setTour({ id: t.id, step: 0, playing: true })} title={t.blurb}>
            ▶ {t.title}
          </button>
        ))}
      </div>
    );
  }

  if (!tour || !step) return null;
  return (
    <div className={`tour-card ${capture ? "capture" : ""}`} key={`${tour.id}-${idx}`}>
      <div className="tour-head">
        <span className="tour-kicker">{tour.title}</span>
        <span className="tour-count">
          {idx + 1} / {steps.length}
        </span>
      </div>
      <h2>{step.title}</h2>
      <p>{step.body}</p>
      {step.facts && step.facts.length > 0 && (
        <div className="tour-facts">
          {step.facts.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </div>
      )}
      <div className="tour-progress">
        {steps.map((s, i) => (
          <button key={s.id} className={i === idx ? "on" : i < idx ? "done" : ""} onClick={() => setTour({ ...tourState, step: i, playing: false })} title={s.title} />
        ))}
      </div>
      {!capture && (
        <div className="tour-controls">
          <button onClick={() => setTour({ ...tourState, step: Math.max(idx - 1, 0), playing: false })} disabled={idx === 0}>
            ← back
          </button>
          <button onClick={() => setTour({ ...tourState, playing: !tourState.playing })}>{tourState.playing ? "❚❚ pause" : "▶ play"}</button>
          <button onClick={() => setTour({ ...tourState, step: Math.min(idx + 1, steps.length - 1), playing: false })} disabled={idx === steps.length - 1}>
            next →
          </button>
          <button className="ghost" onClick={() => setTour(null)}>
            esc · exit
          </button>
        </div>
      )}
    </div>
  );
}
