"use client";

// Loads the systems document (Forgejo / Harbor / Argo CD / rollouts): live
// from the bridge when it's there (refreshed every minute), else the
// committed static copy. Independent of the cluster snapshot's cadence.

import { useEffect } from "react";
import { loadSystems } from "@/model/systems";
import { useStore } from "@/state/store";

export function useSystems() {
  const setSystems = useStore((s) => s.setSystems);
  const dataMode = useStore((s) => s.dataMode);
  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    // try the bridge whenever one is configured (or we are same-origin live)
    const bridge = process.env.NEXT_PUBLIC_BRIDGE_URL;
    const live = bridge != null ? bridge : dataMode === "live" ? "" : null;
    let stop = false;
    const tick = async () => {
      const doc = await loadSystems(live, base);
      if (!stop && doc) setSystems(doc);
    };
    tick();
    const t = live !== null ? setInterval(tick, 60_000) : undefined;
    return () => {
      stop = true;
      if (t) clearInterval(t);
    };
  }, [dataMode, setSystems]);
}
