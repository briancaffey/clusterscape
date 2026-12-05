#!/usr/bin/env node
// Capture the "systems" document: the GitOps machinery around the cluster —
// Forgejo (repos, activity, Actions runs), Harbor (projects, repositories,
// image sizes), Argo CD (apps, sync/health, history) — and stitch real
// rollouts together: commit → CI run → image push → home-lab bump → Argo sync.
//
// Same rules as snapshot.mjs: read-only APIs, sanitized output. With
// PUBLIC=1 (the default when writing into public/, i.e. the committed static
// build) private repo names, descriptions and commit messages are redacted.
//
// Env: FORGEJO_URL FORGEJO_TOKEN HARBOR_URL HARBOR_USER HARBOR_TOKEN
//      KUBECTL (e.g. "ssh a3 k3s kubectl")  OUT (default public/data/systems.json)
//      FORGEJO_OWNER (default brian)  DEPLOY_REPO (default home-lab)

import { execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"; // LAN mkcert endpoints only
const OUT = process.env.OUT ?? "public/data/systems.json";
const PUBLIC = (process.env.PUBLIC ?? (OUT.startsWith("public/") ? "1" : "0")) === "1";
const F = (process.env.FORGEJO_URL ?? "https://forgejo.lan") + "/api/v1";
const H = (process.env.HARBOR_URL ?? "https://harbor.lan") + "/api/v2.0";
const OWNER = process.env.FORGEJO_OWNER ?? "brian";
const DEPLOY_REPO = process.env.DEPLOY_REPO ?? "home-lab";
const DAY = 86400e3;

const fj = async (path) => {
  const r = await fetch(F + path, { headers: process.env.FORGEJO_TOKEN ? { Authorization: `token ${process.env.FORGEJO_TOKEN}` } : {} });
  if (!r.ok) throw new Error(`forgejo ${path}: ${r.status}`);
  return r.json();
};
const hb = async (path) => {
  const auth = Buffer.from(`${process.env.HARBOR_USER ?? ""}:${process.env.HARBOR_TOKEN ?? ""}`).toString("base64");
  const r = await fetch(H + path, { headers: process.env.HARBOR_USER ? { Authorization: `Basic ${auth}` } : {} });
  if (!r.ok) throw new Error(`harbor ${path}: ${r.status}`);
  return r.json();
};
const settle = async (label, p, fallback) => {
  try {
    return await p;
  } catch (e) {
    console.error(`systems: ${label} skipped (${e.message})`);
    return fallback;
  }
};
const firstLine = (s) => (s ?? "").split("\n")[0].slice(0, 120);

// ---- Forgejo ----------------------------------------------------------------
async function collectForge() {
  const repos = (await fj(`/repos/search?limit=50&sort=updated&order=desc`)).data.filter((r) => r.owner.login === OWNER);
  const since = new Date(Date.now() - 14 * DAY).toISOString();
  const out = await Promise.all(
    repos.map(async (r) => {
      const [commits, runs] = await Promise.all([
        settle(`commits ${r.name}`, fj(`/repos/${r.full_name}/commits?since=${since}&limit=50&stat=false&files=false`), []),
        settle(`runs ${r.name}`, fj(`/repos/${r.full_name}/actions/tasks?limit=8`).then((d) => d.workflow_runs ?? []), []),
      ]);
      return {
        name: r.name,
        private: r.private,
        description: (r.description ?? "").slice(0, 140),
        language: r.language || null,
        sizeKB: r.size,
        updatedAt: r.updated_at,
        stars: r.stars_count,
        commits14d: commits.length,
        commits: commits.slice(0, 12).map((c) => ({
          sha: c.sha,
          message: firstLine(c.commit?.message),
          date: c.commit?.committer?.date ?? c.created,
        })),
        runs: runs.map((w) => ({
          id: w.id,
          number: w.run_number,
          workflow: w.workflow_id,
          status: w.status,
          event: w.event,
          sha: w.head_sha,
          title: firstLine(w.display_title),
          startedAt: w.run_started_at ?? w.created_at,
          finishedAt: w.updated_at,
        })),
      };
    }),
  );
  return { url: "forgejo.lan", owner: OWNER, repos: out };
}

// ---- Harbor -----------------------------------------------------------------
async function collectHarbor() {
  const projects = await hb(`/projects?page_size=50`);
  const out = [];
  for (const p of projects) {
    const repos = [];
    for (let page = 1; page < 6; page++) {
      const batch = await hb(`/projects/${p.name}/repositories?page_size=100&page=${page}`);
      repos.push(...batch);
      if (batch.length < 100) break;
    }
    const proxy = p.registry_id != null;
    // sizes/tags: every own image, top proxied ones by pulls (keeps API calls bounded)
    const detailed = proxy ? [...repos].sort((a, b) => b.pull_count - a.pull_count).slice(0, 16) : repos;
    const detail = new Map(
      await Promise.all(
        detailed.map(async (r) => {
          const short = r.name.slice(p.name.length + 1);
          const enc = encodeURIComponent(encodeURIComponent(short));
          const arts = await settle(
            `artifacts ${r.name}`,
            hb(`/projects/${p.name}/repositories/${enc}/artifacts?page_size=3&sort=-push_time&with_tag=true`),
            [],
          );
          return [r.name, arts];
        }),
      ),
    );
    out.push({
      name: p.name,
      proxy,
      upstream: proxy ? (p.name === "ghcr" ? "ghcr.io" : p.name === "dockerhub" ? "docker.io" : p.name) : null,
      repos: repos.map((r) => {
        const arts = detail.get(r.name) ?? [];
        return {
          name: r.name.slice(p.name.length + 1),
          artifacts: r.artifact_count,
          pulls: r.pull_count,
          updatedAt: r.update_time,
          latest: arts[0]
            ? {
                tags: (arts[0].tags ?? []).map((t) => t.name).slice(0, 4),
                sizeBytes: arts[0].size ?? null,
                pushedAt: arts[0].push_time ?? null,
                digest: (arts[0].digest ?? "").slice(0, 19),
              }
            : null,
          recent: arts.map((a) => ({ tags: (a.tags ?? []).map((t) => t.name).slice(0, 2), pushedAt: a.push_time, sizeBytes: a.size })),
        };
      }),
    });
  }
  return { url: "harbor.lan", projects: out };
}

// ---- Argo CD (via kubectl: Application CRs) ----------------------------------
function collectArgo() {
  const [cmd, ...pre] = (process.env.KUBECTL ?? "kubectl").split(/\s+/);
  const items = JSON.parse(
    execFileSync(cmd, [...pre, "get", "applications.argoproj.io", "-n", "argocd", "-o", "json"], { maxBuffer: 64 * 1024 * 1024 }),
  ).items;
  return {
    url: "argocd.lan",
    apps: items.map((a) => {
      const src = a.spec.source ?? a.spec.sources?.[0] ?? {};
      const hist = a.status?.history ?? [];
      return {
        name: a.metadata.name,
        project: a.spec.project,
        namespace: a.spec.destination?.namespace ?? null,
        repo: (src.repoURL ?? "").replace(/^https?:\/\//, "").replace(/\.git$/, ""),
        path: src.path ?? src.chart ?? null,
        multiSource: (a.spec.sources?.length ?? 0) > 1,
        sync: a.status?.sync?.status ?? "Unknown",
        health: a.status?.health?.status ?? "Unknown",
        revision: (a.status?.sync?.revision ?? a.status?.sync?.revisions?.[0] ?? "").slice(0, 12),
        autoSync: !!a.spec.syncPolicy?.automated,
        resources: (a.status?.resources ?? []).length,
        lastSyncAt: a.status?.operationState?.finishedAt ?? null,
        history: hist.slice(-3).map((h) => ({
          revision: (h.revision ?? h.revisions?.[0] ?? "").slice(0, 12),
          deployedAt: h.deployedAt,
        })),
      };
    }),
  };
}

// ---- rollouts: stitch the real chain from the parts -------------------------
function stitchRollouts(forge, harbor, argo) {
  const deploy = forge.repos.find((r) => r.name === DEPLOY_REPO) ?? forge.repos.find((r) => /home-lab|private/.test(r.name) && r.commits.some((c) => /image [0-9a-f]{7,}/.test(c.message)));
  if (!deploy) return [];
  const apps = harbor.projects.find((p) => p.name === "apps");
  const rollouts = [];
  for (const bump of deploy.commits) {
    const tag = bump.message.match(/image ([0-9a-f]{7,40})/)?.[1];
    if (!tag) continue;
    const image = apps?.repos.find((r) => r.recent.some((a) => a.tags.includes(tag)));
    const art = image?.recent.find((a) => a.tags.includes(tag));
    let source = null, run = null;
    for (const repo of forge.repos) {
      const r = repo.runs.find((w) => w.sha?.startsWith(tag));
      if (r) {
        source = repo;
        run = r;
        break;
      }
    }
    const commit = source?.commits.find((c) => c.sha.startsWith(tag)) ?? null;
    // The app that deployed this bump: never the app-of-apps root (it tracks
    // every home-lab commit); prefer the bump's scope, e.g. "deploy(hnfm)".
    const scope = bump.message.match(/^deploy\(([\w.-]+)\)/)?.[1] ?? null;
    const hit = (a) => a.history.some((h) => bump.sha.startsWith(h.revision)) || bump.sha.startsWith(a.revision || "~");
    const cands = argo.apps.filter((a) => !/root$/.test(a.name) && hit(a));
    const app =
      cands.find((a) => scope && (a.name === scope || a.name.includes(scope) || a.namespace === scope)) ??
      argo.apps.find((a) => scope && (a.name === scope || a.namespace === scope)) ??
      cands[0];
    const synced = app?.history.find((h) => bump.sha.startsWith(h.revision))?.deployedAt ?? app?.lastSyncAt ?? null;
    rollouts.push({
      tag,
      sourceRepo: source?.name ?? null,
      commit: commit ? { sha: commit.sha.slice(0, 12), message: commit.message, date: commit.date } : null,
      run: run ? { number: run.number, workflow: run.workflow, status: run.status, startedAt: run.startedAt, finishedAt: run.finishedAt } : null,
      image: image ? { repo: `apps/${image.name}`, pushedAt: art?.pushedAt ?? null, sizeBytes: art?.sizeBytes ?? null } : null,
      bump: { sha: bump.sha.slice(0, 12), message: bump.message, date: bump.date },
      argo: app ? { app: app.name, namespace: app.namespace, syncedAt: synced, health: app.health } : null,
    });
    if (rollouts.length >= 6) break;
  }
  return rollouts;
}

// ---- public sanitization (after stitching, so rollouts can still be found) ---
// Private repos keep their activity numbers but lose their name, description
// and commit/run text. PUBLIC_REPOS lists private repos whose names are public
// anyway (home-lab is mirrored to a public GitHub repo).
const PUBLIC_REPOS = new Set((process.env.PUBLIC_REPOS ?? "home-lab").split(",").filter(Boolean));
// Commit messages / run titles stay only for repos whose history the tours
// narrate and that are public anyway; everything else keeps numbers, not text.
const PUBLIC_TEXT = new Set((process.env.PUBLIC_TEXT_REPOS ?? "home-lab,hn.fm,clusterscape").split(",").filter(Boolean));
function publicize(doc) {
  const alias = new Map();
  doc.forge.repos.forEach((r, i) => {
    if (!PUBLIC_TEXT.has(r.name)) {
      r.commits.forEach((c) => (c.message = ""));
      r.runs.forEach((w) => (w.title = ""));
    }
    if (!r.private || PUBLIC_REPOS.has(r.name)) return;
    alias.set(r.name, `private-${i + 1}`);
    r.name = alias.get(r.name);
    r.description = "";
  });
  for (const ro of doc.rollouts) {
    if (ro.sourceRepo && alias.has(ro.sourceRepo)) {
      ro.sourceRepo = alias.get(ro.sourceRepo);
      if (ro.commit) ro.commit.message = "";
    }
  }
  return doc;
}

// ---- assemble ----------------------------------------------------------------
console.error("capturing systems…");
const [forge, harbor] = await Promise.all([
  settle("forgejo", collectForge(), { url: "forgejo.lan", owner: OWNER, repos: [] }),
  settle("harbor", collectHarbor(), { url: "harbor.lan", projects: [] }),
]);
let argo = { url: "argocd.lan", apps: [] };
try {
  argo = collectArgo();
} catch (e) {
  console.error(`systems: argo skipped (${e.message})`);
}
const doc = {
  capturedAt: new Date().toISOString(),
  public: PUBLIC,
  forge,
  harbor,
  argo,
  rollouts: stitchRollouts(forge, harbor, argo),
};
if (PUBLIC) publicize(doc);

let json = JSON.stringify(doc, null, 1)
  .replace(/([a-z0-9-]+)\.[a-z0-9-]+\.ts\.net/gi, "$1.<tailnet>.ts.net")
  .replace(/tskey-[A-Za-z0-9-_]+/g, "tskey-<redacted>")
  .replace(/100\.\d{1,3}\.\d{1,3}\.\d{1,3}/g, "100.x.x.x");
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, json);
console.error(
  `wrote ${OUT} — ${forge.repos.length} repos, ${harbor.projects.reduce((n, p) => n + p.repos.length, 0)} images, ` +
    `${argo.apps.length} argo apps, ${doc.rollouts.length} rollouts${PUBLIC ? " (public-sanitized)" : ""}`,
);
