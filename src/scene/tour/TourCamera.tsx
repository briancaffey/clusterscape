"use client";

// Cinematic tour camera: on each step it glides from wherever it is to the
// step's pose along a smooth ease (position and look-at interpolate
// separately so the move reads as a dolly + pan, not a jump), then drifts in a
// slow orbit while the step dwells. Deterministic given the step index and
// elapsed time, which is what video capture needs.

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { useStore } from "@/state/store";
import { useTourSteps } from "@/tours";

const MOVE_S = 2.6;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function TourCamera() {
  const { steps } = useTourSteps();
  const stepIdx = useStore((s) => s.tour?.step ?? 0);
  const step = steps[Math.min(stepIdx, steps.length - 1)];
  const { camera } = useThree();
  const from = useRef({ pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 42 });
  const look = useRef(new THREE.Vector3());
  const t0 = useRef(0);
  const clockRef = useRef(0);

  // start a new move whenever the step changes
  useEffect(() => {
    from.current.pos.copy(camera.position);
    from.current.target.copy(look.current);
    from.current.fov = (camera as THREE.PerspectiveCamera).fov ?? 42;
    t0.current = clockRef.current;
  }, [stepIdx, step?.id, camera]);

  useFrame((_, dt) => {
    clockRef.current += dt;
    if (!step) return;
    const k = ease(Math.min(1, (clockRef.current - t0.current) / MOVE_S));
    const toPos = new THREE.Vector3(...step.camera.position);
    const toTarget = new THREE.Vector3(...step.camera.target);
    // after arriving, orbit slowly around the target
    const drift = Math.max(0, clockRef.current - t0.current - MOVE_S) * 0.035;
    if (drift > 0) toPos.sub(toTarget).applyAxisAngle(new THREE.Vector3(0, 1, 0), drift).add(toTarget);
    camera.position.lerpVectors(from.current.pos, toPos, k);
    look.current.lerpVectors(from.current.target, toTarget, k);
    camera.lookAt(look.current);
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = THREE.MathUtils.lerp(from.current.fov, step.camera.fov ?? 42, k);
    cam.updateProjectionMatrix();
  });

  return <PerspectiveCamera makeDefault fov={42} position={[120, 90, 120]} near={0.5} far={1500} />;
}
