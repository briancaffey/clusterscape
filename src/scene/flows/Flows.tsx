"use client";

// Draws the data flows. Today: the GitOps rollout, built from the real latest
// rollout. At rest every leg is ambient (faint arcs, small packets looping);
// when a tour plays a leg it lights up and the legs before it read as done.

import { useMemo } from "react";
import { useStore } from "@/state/store";
import { buildGitOpsFlow } from "@/model/flows/gitops";
import { FlowArc, type ArcMode } from "./FlowArc";

export function useGitOpsFlow() {
  const layout = useStore((s) => s.layout);
  const systems = useStore((s) => s.systems);
  const snapshot = useStore((s) => s.snapshot);
  return useMemo(
    () => (layout && systems && snapshot ? buildGitOpsFlow(layout, systems, snapshot) : null),
    [layout, systems, snapshot],
  );
}

export function Flows() {
  const flow = useGitOpsFlow();
  const playing = useStore((s) => s.flow);
  if (!flow) return null;
  const legIds = flow.legs.map((l) => l.id);
  const activeIdx = playing?.name === "gitops" && playing.leg ? legIds.indexOf(playing.leg as (typeof legIds)[number]) : -1;
  const touring = playing?.name === "gitops";

  return (
    <group>
      {flow.legs.map((leg, i) => {
        const mode: ArcMode = !touring ? "ambient" : i === activeIdx ? "active" : i < activeIdx ? "done" : activeIdx === -1 ? "ambient" : "hidden";
        return <FlowArc key={leg.id} leg={leg} mode={mode} phase={i * 0.13} speed={0.12} />;
      })}
    </group>
  );
}
