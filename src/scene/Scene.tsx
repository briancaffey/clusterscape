"use client";

// Scene root. Composition only — every concern lives in its own module:
//   env/       lighting, atmosphere, post-processing
//   nodes/     machine islands (platform, reactor, gauges, crown)
//   systems/   the GitOps district (Mac, Forgejo, runner, Harbor, Argo CD)
//   flows/     animated data flows between things
//   tour/      guided-tour camera + highlight beacons
//   *.tsx      pods, services, ingresses, volumes, logo badges

import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useStore } from "@/state/store";
import { Rig } from "./Rig";
import { Lighting } from "./env/Lighting";
import { Atmosphere } from "./env/Atmosphere";
import { PostFX } from "./env/PostFX";
import { Islands } from "./nodes/Islands";
import { District } from "./systems/District";
import { Flows } from "./flows/Flows";
import { Beacons } from "./tour/Beacons";
import { Pods } from "./Pods";
import { Services } from "./Services";
import { Ingresses } from "./Ingresses";
import { Volumes } from "./Volumes";
import { LogoBadges } from "./LogoBadges";

export function Scene() {
  const snapshot = useStore((s) => s.snapshot);
  const setSelected = useStore((s) => s.setSelected);
  if (!snapshot) return null;

  return (
    <Canvas
      shadows="soft"
      dpr={[1, 2]}
      gl={{ antialias: false, toneMapping: THREE.NoToneMapping, powerPreference: "high-performance" }}
      onPointerMissed={() => setSelected(null)}
      style={{ position: "absolute", inset: 0 }}
    >
      <Atmosphere />
      <Lighting />
      <Rig />

      <Islands />
      <Pods />
      <Services />
      <Ingresses />
      <Volumes />
      <LogoBadges />
      <District />
      <Flows />
      <Beacons />

      <PostFX />
    </Canvas>
  );
}
