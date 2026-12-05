"use client";

// Lighting rig: an in-scene environment map built from Lightformers (studio
// panels, no network fetch) so physical materials get crisp reflections, a
// cool key light with soft shadows, and a warm/cool rim pair for the sci-fi
// two-tone look.

import { Environment, Lightformer } from "@react-three/drei";
import { useStore } from "@/state/store";
import { PALETTES } from "../palette";

export function Lighting() {
  const theme = useStore((s) => s.theme);
  const layout = useStore((s) => s.layout);
  const pal = PALETTES[theme];
  const ext = (layout?.extent ?? 60) + 40;
  const night = theme === "night";

  return (
    <>
      <Environment resolution={256} frames={1} background={false} environmentIntensity={night ? 0.55 : 1}>
        {/* overhead softbox */}
        <Lightformer form="rect" intensity={night ? 2.2 : 4} position={[0, 60, 0]} rotation-x={Math.PI / 2} scale={[120, 120, 1]} color={night ? "#9fc4ff" : "#ffffff"} />
        {/* neon strips that read as rim reflections on metal */}
        <Lightformer form="rect" intensity={night ? 6 : 2} position={[-80, 12, 20]} rotation-y={Math.PI / 2} scale={[160, 3, 1]} color="#3ef0ff" />
        <Lightformer form="rect" intensity={night ? 5 : 1.5} position={[80, 10, -20]} rotation-y={-Math.PI / 2} scale={[160, 3, 1]} color="#ff3df2" />
        <Lightformer form="ring" intensity={night ? 3 : 1} position={[0, 20, -90]} scale={30} color="#8b5cff" />
        <Lightformer form="rect" intensity={night ? 1.2 : 2} position={[0, -40, 0]} rotation-x={-Math.PI / 2} scale={[200, 200, 1]} color={night ? "#0b1a33" : "#c8d6ea"} />
      </Environment>

      <hemisphereLight intensity={night ? 0.35 : 0.9} color={night ? "#9fbfff" : "#ffffff"} groundColor={night ? "#0a0f1f" : "#b7c6de"} />
      <directionalLight
        castShadow
        position={[ext * 0.6, ext * 1.1, ext * 0.4]}
        intensity={pal.keyIntensity * 1.6}
        color={pal.keyColor}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-ext}
        shadow-camera-right={ext}
        shadow-camera-top={ext}
        shadow-camera-bottom={-ext}
        shadow-camera-near={1}
        shadow-camera-far={ext * 4}
      />
      {/* two-tone rims: cyan from the left, magenta from the right */}
      <directionalLight position={[-ext, ext * 0.3, ext * 0.2]} intensity={night ? 0.9 : 0.3} color="#3ef0ff" />
      <directionalLight position={[ext, ext * 0.25, -ext * 0.3]} intensity={night ? 0.7 : 0.25} color="#ff5ce8" />
    </>
  );
}
