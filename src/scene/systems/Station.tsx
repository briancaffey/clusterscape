"use client";

// Shared frame for a GitOps station: platform + label + pick target. The
// station-specific scene is passed as children (positioned on the deck).

import type { ReactNode } from "react";
import type { StationLayout } from "@/model/layout";
import { sysIds } from "@/model/systems";
import { usePick, useFocus } from "../interact";
import { Platform } from "../nodes/Platform";
import { Label } from "../Label";
import { STATION_COLOR } from "../palette";

export const STATION_TITLE: Record<StationLayout["id"], [string, string]> = {
  mac: ["M1 MacBook", "where code is written"],
  forgejo: ["Forgejo", "git server · forgejo.lan"],
  runner: ["Actions runner", "builds images (dind)"],
  harbor: ["Harbor", "container registry · harbor.lan"],
  argocd: ["Argo CD", "GitOps sync · argocd.lan"],
};

export function Station({
  station,
  children,
  labelY,
  subtitle,
  segments = 8,
}: {
  station: StationLayout;
  children?: ReactNode;
  labelY: number;
  subtitle?: string;
  segments?: number;
}) {
  const id = sysIds.station(station.id);
  const pick = usePick(id);
  const { active } = useFocus(id);
  const color = STATION_COLOR[station.id];
  const [title, sub] = STATION_TITLE[station.id];
  return (
    <group position={station.position}>
      <group {...pick}>
        <Platform radius={station.radius} trim={color} active={active} segments={segments} height={1.8} pylons={segments <= 8} />
      </group>
      {children}
      <Label position={[0, labelY, 0]} title={title} subtitle={subtitle ?? sub} accent={color} size={1.15} focus={active} screenMin={13} />
    </group>
  );
}
