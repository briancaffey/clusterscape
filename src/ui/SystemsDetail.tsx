"use client";

// Detail panel for the GitOps district: stations, repos, Harbor images and
// Argo CD apps — the real numbers behind what you clicked, with relative
// times and the related rollout when there is one.

import { useMemo } from "react";
import { useStore } from "@/state/store";
import type { ArgoApp, ForgeRepo, HarborRepo, SystemsSnapshot } from "@/model/systems";
import { STATION_COLOR } from "@/scene/palette";
import { STATION_TITLE } from "@/scene/systems/Station";
import { bytes, clock, dur } from "@/tours/camera";

export const SYSTEM_KINDS = new Set(["sys", "repo", "image", "app"]);

const ago = (iso: string | null | undefined, now: number) => (iso ? `${dur(now - new Date(iso).getTime())} ago` : "—");

export function SystemsDetail({ id }: { id: string }) {
  const systems = useStore((s) => s.systems);
  const setSelected = useStore((s) => s.setSelected);
  const kind = id.slice(0, id.indexOf(":"));
  const key = id.slice(id.indexOf(":") + 1);
  const now = systems ? new Date(systems.capturedAt).getTime() : Date.now();
  const body = useMemo(() => (systems ? render(kind, key, systems, now) : null), [systems, kind, key, now]);
  if (!systems || !body) return null;
  return (
    <aside className="hud panel">
      <div className="panel-head">
        <span className="chip" style={{ background: body.color }}>{body.chip}</span>
        <h2>{body.title}</h2>
        <button className="close" onClick={() => setSelected(null)}>×</button>
      </div>
      {body.lines.length > 0 && (
        <ul className="facts">
          {body.lines.map(([k, v]) => (
            <li key={k}><span className="dim">{k}</span> {v}</li>
          ))}
        </ul>
      )}
      {body.list && (
        <>
          <h3>{body.list.title}</h3>
          <ul>
            {body.list.items.map((it, i) => (
              <li key={i} className={it.onClick ? "link" : ""} onClick={it.onClick ? () => setSelected(it.onClick!) : undefined}>
                {it.text}
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}

type Body = {
  chip: string;
  color: string;
  title: string;
  lines: [string, string][];
  list?: { title: string; items: { text: string; onClick?: string }[] };
};

function render(kind: string, key: string, sys: SystemsSnapshot, now: number): Body | null {
  if (kind === "sys") {
    const [title, sub] = STATION_TITLE[key as keyof typeof STATION_TITLE] ?? [key, ""];
    const color = STATION_COLOR[key] ?? "#4a5c7a";
    if (key === "forgejo")
      return {
        chip: "git server", color, title,
        lines: [["what", sub], ["repos", String(sys.forge.repos.length)], ["commits 14 d", String(sys.forge.repos.reduce((n, r) => n + r.commits14d, 0))]],
        list: { title: "repos", items: sys.forge.repos.map((r) => ({ text: `${r.name} · ${r.commits14d} commits · ${ago(r.updatedAt, now)}`, onClick: `repo:${r.name}` })) },
      };
    if (key === "harbor")
      return {
        chip: "registry", color, title,
        lines: [["what", sub], ...sys.harbor.projects.map((p) => [p.name, `${p.repos.length} images${p.proxy ? ` · cache of ${p.upstream}` : ""}`] as [string, string])],
        list: { title: "built here (apps)", items: (sys.harbor.projects.find((p) => p.name === "apps")?.repos ?? []).map((r) => ({ text: `${r.name} · ${bytes(r.latest?.sizeBytes)} · ${ago(r.latest?.pushedAt, now)}`, onClick: `image:apps/${r.name}` })) },
      };
    if (key === "argocd") {
      const bad = sys.argo.apps.filter((a) => a.sync !== "Synced" || a.health !== "Healthy");
      return {
        chip: "gitops", color, title,
        lines: [["what", sub], ["apps", String(sys.argo.apps.length)], ["synced & healthy", String(sys.argo.apps.length - bad.length)]],
        list: { title: bad.length ? "needs attention" : "apps", items: (bad.length ? bad : sys.argo.apps).map((a) => ({ text: `${a.name} · ${a.sync} / ${a.health}`, onClick: `app:${a.name}` })) },
      };
    }
    if (key === "runner") {
      const runs = sys.forge.repos.flatMap((r) => r.runs.map((w) => ({ ...w, repo: r.name }))).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      return {
        chip: "ci", color, title,
        lines: [["what", sub], ["recent runs", String(runs.length)], ["success", String(runs.filter((r) => r.status === "success").length)]],
        list: { title: "latest runs", items: runs.slice(0, 12).map((w) => ({ text: `${w.repo} #${w.number} · ${w.status} · ${dur(new Date(w.finishedAt).getTime() - new Date(w.startedAt).getTime())} · ${ago(w.startedAt, now)}` })) },
      };
    }
    return { chip: "workstation", color, title, lines: [["what", sub], ["pushes to", sys.forge.url]] };
  }
  if (kind === "repo") {
    const r: ForgeRepo | undefined = sys.forge.repos.find((x) => x.name === key);
    if (!r) return null;
    return {
      chip: r.private ? "private repo" : "repo", color: STATION_COLOR.forgejo, title: r.name,
      lines: [
        ...(r.description ? [["about", r.description] as [string, string]] : []),
        ["language", r.language ?? "—"], ["commits 14 d", String(r.commits14d)], ["updated", ago(r.updatedAt, now)], ["size", `${(r.sizeKB / 1024).toFixed(1)} MB`],
      ],
      list: { title: "recent commits", items: r.commits.slice(0, 8).map((c) => ({ text: `${c.sha.slice(0, 7)} ${c.message || "(private)"} · ${clock(c.date)}` })) },
    };
  }
  if (kind === "image") {
    const [project, ...rest] = key.split("/");
    const r: HarborRepo | undefined = sys.harbor.projects.find((p) => p.name === project)?.repos.find((x) => x.name === rest.join("/"));
    if (!r) return null;
    return {
      chip: "image", color: STATION_COLOR.harbor, title: `${project}/${r.name}`,
      lines: [["artifacts", String(r.artifacts)], ["pulls", String(r.pulls)], ["latest size", bytes(r.latest?.sizeBytes)], ["latest tags", r.latest?.tags.join(", ") || "—"], ["pushed", ago(r.latest?.pushedAt, now)]],
      list: { title: "recent pushes", items: r.recent.map((a) => ({ text: `${a.tags.join(", ") || "untagged"} · ${bytes(a.sizeBytes)} · ${clock(a.pushedAt)}` })) },
    };
  }
  if (kind === "app") {
    const a: ArgoApp | undefined = sys.argo.apps.find((x) => x.name === key);
    if (!a) return null;
    return {
      chip: "argo app", color: STATION_COLOR.argocd, title: a.name,
      lines: [["sync", a.sync], ["health", a.health], ["namespace", a.namespace ?? "—"], ["source", `${a.repo}${a.path ? ` · ${a.path}` : ""}`], ["revision", a.revision || "—"], ["auto-sync", a.autoSync ? "on" : "off"], ["resources", String(a.resources)], ["last sync", ago(a.lastSyncAt, now)]],
      list: { title: "history", items: a.history.slice().reverse().map((h) => ({ text: `${h.revision} · ${clock(h.deployedAt)}` })) },
    };
  }
  return null;
}
