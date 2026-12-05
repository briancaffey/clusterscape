"use client";

// One way to make anything hoverable/clickable: spread usePick(id) onto a mesh
// or group. Keeps every scene component consistent with the HUD.

import type { ThreeEvent } from "@react-three/fiber";
import { useStore } from "@/state/store";

export function usePick(id: string) {
  const setHovered = useStore((s) => s.setHovered);
  const setSelected = useStore((s) => s.setSelected);
  return {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHovered(id);
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      setHovered(null);
      document.body.style.cursor = "";
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      setSelected(id);
    },
  };
}

/** Is this entity the hovered/selected/highlighted one? (cheap selector) */
export function useFocus(id: string) {
  const hovered = useStore((s) => s.hovered === id);
  const selected = useStore((s) => s.selected === id);
  const highlighted = useStore((s) => s.highlight.includes(id));
  return { hovered, selected, highlighted, active: hovered || selected || highlighted };
}
