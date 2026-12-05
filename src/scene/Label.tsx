"use client";

// Billboarded label with level-of-detail: every frame it measures how many
// screen pixels its title would occupy (ortho: zoom; perspective: distance and
// fov) and only shows when that's readable — the subtitle needs more room
// than the title. `focus` forces it on (hovered / selected / highlighted).
// Net effect: the overview shows a few big names, detail appears as you
// approach, and nothing piles up.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import * as THREE from "three";
import { useStore } from "@/state/store";
import { PALETTES } from "./palette";

const tmp = new THREE.Vector3();

/** Screen pixels per world unit at a point, for either camera type. */
export function pxPerUnit(camera: THREE.Camera, at: THREE.Vector3, viewportH: number) {
  if ((camera as THREE.OrthographicCamera).isOrthographicCamera) return (camera as THREE.OrthographicCamera).zoom;
  const cam = camera as THREE.PerspectiveCamera;
  const d = cam.position.distanceTo(at);
  return viewportH / (2 * d * Math.tan(((cam.fov / 2) * Math.PI) / 180));
}

export function Label({
  position,
  title,
  subtitle,
  accent,
  size = 1,
  focus = false,
  minPx = 13,
  screenMin,
}: {
  position: [number, number, number];
  title: string;
  subtitle?: string;
  accent?: string;
  size?: number;
  focus?: boolean;
  /** smallest on-screen title height (px) at which the label shows */
  minPx?: number;
  /** primary names: never smaller than this many px (scaled up from afar, always shown) */
  screenMin?: number;
}) {
  const theme = useStore((s) => s.theme);
  const pal = PALETTES[theme];
  const group = useRef<THREE.Group>(null);
  const sub = useRef<THREE.Group>(null);
  const w = Math.max(title.length * 0.62, (subtitle?.length ?? 0) * 0.27) * size + 1.2 * size;

  useFrame(({ camera, size: vp }) => {
    if (!group.current) return;
    group.current.getWorldPosition(tmp);
    const px = 0.95 * size * pxPerUnit(camera, tmp, vp.height);
    if (screenMin) {
      group.current.visible = true;
      group.current.scale.setScalar(Math.max(1, screenMin / Math.max(px, 0.01)));
    } else group.current.visible = focus || px >= minPx;
    if (sub.current) sub.current.visible = focus || px >= Math.max(minPx, 13) * 1.6;
  });

  return (
    // labels draw on top of geometry (renderOrder + no depth test) so a crown
    // or tower never hides a name
    <group ref={group} position={position} renderOrder={999}>
      <Billboard>
        <group ref={sub}>
          {subtitle && (
            <>
              <mesh position={[0, -0.82 * size, -0.02]}>
                <planeGeometry args={[w, 0.62 * size]} />
                <meshBasicMaterial color={pal.bg} transparent opacity={0.55} toneMapped={false} depthWrite={false} depthTest={false} />
              </mesh>
              <Text position={[0, -0.82 * size, 0]} fontSize={0.4 * size} color={pal.subtext} anchorY="middle" renderOrder={1000} material-depthTest={false}>
                {subtitle}
              </Text>
            </>
          )}
        </group>
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[title.length * 0.62 * size + 1.2 * size, 1.25 * size]} />
          <meshBasicMaterial color={pal.bg} transparent opacity={theme === "night" ? 0.6 : 0.5} toneMapped={false} depthWrite={false} depthTest={false} />
        </mesh>
        {accent && (
          <mesh position={[-(title.length * 0.62 * size + 1.2 * size) / 2 + 0.06 * size, 0, -0.01]}>
            <planeGeometry args={[0.1 * size, 1.25 * size]} />
            <meshBasicMaterial color={accent} toneMapped={false} depthTest={false} />
          </mesh>
        )}
        <Text fontSize={0.95 * size} color={pal.text} letterSpacing={0.04} anchorY="middle" fontWeight={700} renderOrder={1000} material-depthTest={false}>
          {title}
        </Text>
      </Billboard>
    </group>
  );
}
