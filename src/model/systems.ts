// The "systems" document: the GitOps machinery around the cluster, from
// scripts/systems.mjs (static: public/data/systems.json, live: /api/systems).
// Kept separate from ClusterSnapshot because it comes from app APIs
// (Forgejo, Harbor, Argo CD) rather than the Kubernetes API, on its own cadence.

export interface RepoCommit {
  sha: string;
  message: string;
  date: string;
}

export interface RepoRun {
  id: number;
  number: number;
  workflow: string;
  status: string;
  event: string;
  sha: string;
  title: string;
  startedAt: string;
  finishedAt: string;
}

export interface ForgeRepo {
  name: string;
  private: boolean;
  description: string;
  language: string | null;
  sizeKB: number;
  updatedAt: string;
  stars: number;
  commits14d: number;
  commits: RepoCommit[];
  runs: RepoRun[];
}

export interface HarborArtifact {
  tags: string[];
  sizeBytes: number | null;
  pushedAt: string | null;
  digest?: string;
}

export interface HarborRepo {
  name: string;
  artifacts: number;
  pulls: number;
  updatedAt: string;
  latest: HarborArtifact | null;
  recent: HarborArtifact[];
}

export interface HarborProject {
  name: string;
  proxy: boolean;
  upstream: string | null;
  repos: HarborRepo[];
}

export interface ArgoApp {
  name: string;
  project: string;
  namespace: string | null;
  repo: string;
  path: string | null;
  multiSource: boolean;
  sync: string;
  health: string;
  revision: string;
  autoSync: boolean;
  resources: number;
  lastSyncAt: string | null;
  history: { revision: string; deployedAt: string }[];
}

/** One real end-to-end deployment, stitched from the parts. */
export interface Rollout {
  tag: string;
  sourceRepo: string | null;
  commit: { sha: string; message: string; date: string } | null;
  run: { number: number; workflow: string; status: string; startedAt: string; finishedAt: string } | null;
  image: { repo: string; pushedAt: string | null; sizeBytes: number | null } | null;
  bump: { sha: string; message: string; date: string };
  argo: { app: string; namespace: string | null; syncedAt: string | null; health: string } | null;
}

export interface SystemsSnapshot {
  capturedAt: string;
  public: boolean;
  forge: { url: string; owner: string; repos: ForgeRepo[] };
  harbor: { url: string; projects: HarborProject[] };
  argo: { url: string; apps: ArgoApp[] };
  rollouts: Rollout[];
}

/** Typed ids for systems entities (hover/select/highlight all use these). */
export const sysIds = {
  station: (name: string) => `sys:${name}`, // mac | forgejo | runner | harbor | argocd
  repo: (name: string) => `repo:${name}`,
  image: (project: string, repo: string) => `image:${project}/${repo}`,
  app: (name: string) => `app:${name}`,
};

export async function loadSystems(liveBase: string | null, staticBase: string): Promise<SystemsSnapshot | null> {
  const tryFetch = async (url: string) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    return (await r.json()) as SystemsSnapshot;
  };
  if (liveBase !== null) {
    try {
      return await tryFetch(`${liveBase}/api/systems`);
    } catch {
      /* fall through to the static copy */
    }
  }
  try {
    return await tryFetch(`${staticBase}/data/systems.json`);
  } catch {
    return null;
  }
}
