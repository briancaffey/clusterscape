export type Vec3 = [number, number, number];

export interface Placement {
  position: Vec3;
  scale: number;
}

export interface PadLayout {
  ns: string;
  center: Vec3;
  radius: number;
}

export interface IslandLayout {
  node: string;
  position: Vec3;
  radius: number;
  pads: PadLayout[];
}

/** A "station" of the GitOps district (Mac, Forgejo, runner, Harbor, Argo CD). */
export interface StationLayout {
  id: "mac" | "forgejo" | "runner" | "harbor" | "argocd";
  position: Vec3;
  radius: number;
  /** Node whose pods actually run this system (for the tether), if any. */
  hostNode: string | null;
}

export interface ZoneLayout {
  subnet: string; // "192.168.5"
  nodes: string[];
  arc: [number, number]; // angular extent on the ring (radians)
  radius: number;
}

/** A structure that hosts many ingresses (the Traefik arch, the tailnet mast). */
export interface GatewayLayout {
  id: "traefik" | "tailnet";
  position: Vec3; // base centre on the floor of the structure
  rotationY: number; // face points at the archipelago centre
  width: number;
  height: number;
  count: number;
}

export interface SceneLayout {
  islands: IslandLayout[];
  placements: Map<string, Placement>; // entity id -> where it lives
  center: Vec3; // archipelago center (the control plane)
  ringRadius: number; // distance of the ring islands from the center
  extent: number; // radius that contains every island
  zones: ZoneLayout[];
  stations: StationLayout[];
  gateways: GatewayLayout[];
}
