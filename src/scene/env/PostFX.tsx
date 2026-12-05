"use client";

// Post-processing: ambient occlusion for contact and depth, bloom only on
// genuinely bright (emissive / toneMapped=false) surfaces, a touch of
// chromatic aberration + film grain for the camera feel, vignette, and AgX
// tone mapping last so highlights roll off gracefully instead of clipping.

import { Bloom, ChromaticAberration, EffectComposer, N8AO, Noise, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import { Vector2 } from "three";
import { useStore } from "@/state/store";
import { PALETTES } from "../palette";

const CA_OFFSET = new Vector2(0.0006, 0.0004);

export function PostFX() {
  const theme = useStore((s) => s.theme);
  const capture = useStore((s) => s.capture);
  const pal = PALETTES[theme];
  const night = theme === "night";
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={3} intensity={night ? 2.2 : 1.6} distanceFalloff={1.2} halfRes quality="medium" />
      <Bloom mipmapBlur intensity={pal.bloom} luminanceThreshold={0.85} luminanceSmoothing={0.2} radius={0.72} />
      <ChromaticAberration offset={CA_OFFSET} radialModulation modulationOffset={0.35} />
      <Noise opacity={capture ? 0.025 : night ? 0.04 : 0.02} blendFunction={BlendFunction.OVERLAY} />
      <Vignette eskil={false} offset={0.22} darkness={night ? 0.72 : 0.3} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <SMAA />
    </EffectComposer>
  );
}
