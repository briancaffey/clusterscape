// "How a change reaches the cluster": the GitOps tour. Every caption is built
// from the real latest rollout (commit, CI run, image, bump, Argo sync), so
// the tour retells something that actually happened.

import { ids } from "@/model/types";
import { sysIds } from "@/model/systems";
import { buildGitOpsFlow } from "@/model/flows/gitops";
import { resolvePosition } from "@/model/positions";
import { sortRepos } from "@/model/layout/slots";
import type { Vec3 } from "@/model/layout";
import { bytes, clock, dur, frame } from "./camera";
import type { Tour, TourContext, TourStep } from "./types";

const ms = (a?: string | null, b?: string | null) => (a && b ? new Date(b).getTime() - new Date(a).getTime() : NaN);

export const gitopsTour: Tour = {
  id: "gitops",
  title: "GitOps: from a commit to a running pod",
  blurb: "Follow a real change from the MacBook through Forgejo, the runner, Harbor and Argo CD onto a node.",
  build(ctx: TourContext): TourStep[] {
    const { layout, systems, snapshot } = ctx;
    const pos = (id: string) => resolvePosition(id, layout, systems);
    const at = (...idsIn: string[]) => idsIn.map(pos).filter((p): p is Vec3 => !!p);
    const st = (id: string) => sysIds.station(id);
    const flow = systems ? buildGitOpsFlow(layout, systems, snapshot) : null;
    const allIslands = layout.islands.map((i) => i.position);
    const allStations = layout.stations.map((s) => s.position);

    if (!systems || !flow) {
      return [
        {
          id: "no-data",
          title: "The GitOps district",
          body: "Mac → Forgejo → runner → Harbor → Argo CD. The systems data isn't loaded yet, so this tour can't replay a real rollout.",
          camera: frame(allStations, { elevation: 0.5 }),
          highlight: layout.stations.map((s) => st(s.id)),
          dwell: 8,
        },
      ];
    }

    const r = flow.rollout;
    const src = r.sourceRepo ?? "a repo";
    const leg = (id: string) => flow.legs.find((l) => l.id === id)!;
    const busiest = sortRepos(systems.forge.repos).slice(0, 3).map((x) => x.name);
    const harbor = systems.harbor.projects;
    const own = harbor.find((p) => p.name === "apps")?.repos.length ?? 0;
    const cached = harbor.filter((p) => p.proxy).map((p) => `${p.upstream} ${p.repos.length}`).join(" · ");
    const apps = systems.argo.apps;
    const good = apps.filter((a) => a.sync === "Synced" && a.health === "Healthy").length;
    const nsId = flow.targetNs ? `namespace:${flow.targetNs}` : null;
    const target = flow.targetNode ? ids.node(flow.targetNode) : null;
    const total = ms(r.commit?.date, r.argo?.syncedAt);
    const deployRepo = leg("bump").focus[1]?.replace("repo:", "") ?? "home-lab";

    return [
      {
        id: "overview",
        title: "Seven machines, one source of truth",
        body: "Nothing on this cluster is changed by hand. Every change starts as a git commit and is carried to the machines by the systems in front: the GitOps district. Let's follow one real change all the way.",
        facts: [`${layout.islands.length} nodes`, `${snapshot.pods.length} pods`, `${apps.length} Argo apps`],
        camera: frame([...allIslands, ...allStations], { elevation: 0.72, padding: 1.05 }),
        highlight: layout.stations.map((s) => st(s.id)),
        dwell: 9,
      },
      {
        id: "push",
        title: "1 · A commit on the MacBook",
        body: `It starts on the M1 MacBook: a commit to ${src} — “${r.commit?.message ?? "a change"}” — pushed to Forgejo with a plain git push.`,
        facts: [r.commit ? `commit ${r.commit.sha.slice(0, 7)}` : "commit", clock(r.commit?.date)],
        camera: frame(at(st("mac"), sysIds.repo(src)), { elevation: 0.45, padding: 1.6 }),
        highlight: leg("push").focus,
        flow: { name: "gitops", leg: "push" },
        dwell: 8,
      },
      {
        id: "forgejo",
        title: "2 · Forgejo stores it and fires a workflow",
        body: `Forgejo is the git server: ${systems.forge.repos.length} repos live here, the busiest being ${busiest.join(", ")}. Each tower's height is its commits over two weeks. A push to ${src} triggers that repo's Actions workflow.`,
        facts: [`${systems.forge.repos.reduce((n, x) => n + x.commits14d, 0)} commits / 14 d`, r.run ? `workflow ${r.run.workflow}` : "workflow"],
        camera: frame(at(st("forgejo"), st("runner")), { elevation: 0.5, padding: 1.25 }),
        highlight: leg("trigger").focus,
        flow: { name: "gitops", leg: "trigger" },
        dwell: 9,
      },
      {
        id: "build",
        title: "3 · The runner builds a container image",
        body: `The Forgejo Actions runner, a Docker-in-Docker pod on ${layout.stations.find((s) => s.id === "runner")?.hostNode ?? "a node"}, checks out the commit and builds an image. Run #${r.run?.number ?? "?"} took ${dur(ms(r.run?.startedAt, r.run?.finishedAt))} and finished ${r.run?.status ?? "—"}.`,
        facts: [`run #${r.run?.number ?? "?"}`, dur(ms(r.run?.startedAt, r.run?.finishedAt)), r.run?.status ?? "—"],
        camera: frame(at(st("runner"), st("harbor")), { elevation: 0.42, padding: 1.3 }),
        highlight: leg("build").focus,
        flow: { name: "gitops", leg: "build" },
        dwell: 9,
      },
      {
        id: "harbor",
        title: "4 · Harbor stores the image",
        body: `The image lands in Harbor, the cluster's own registry: ${r.image?.repo ?? "apps/…"} (${bytes(r.image?.sizeBytes)}), tagged with the commit. The yard holds the ${own} images built here; the piers are pull-through caches for upstream registries (${cached}), so nodes never pull from the internet directly.`,
        facts: [r.image?.repo ?? "image", bytes(r.image?.sizeBytes), `pushed ${clock(r.image?.pushedAt)}`],
        camera: frame(at(st("harbor")), { elevation: 0.55, padding: 1.6, minDist: 22 }),
        highlight: [leg("build").focus[1]],
        dwell: 9,
      },
      {
        id: "bump",
        title: "5 · CI bumps the deploy repo",
        body: `The workflow's last step writes the new image tag into ${deployRepo}, the repo that describes the whole cluster: “${r.bump.message}”. That commit is the actual deployment request.`,
        facts: [`commit ${r.bump.sha.slice(0, 7)}`, clock(r.bump.date)],
        camera: frame(at(st("runner"), sysIds.repo(deployRepo)), { elevation: 0.5, padding: 1.5 }),
        highlight: leg("bump").focus,
        flow: { name: "gitops", leg: "bump" },
        dwell: 8,
      },
      {
        id: "detect",
        title: "6 · Argo CD notices the change",
        body: `Argo CD watches ${deployRepo} (a Forgejo webhook makes it instant). It compares git with what's running across ${apps.length} applications — ${good} are synced and healthy right now — and sees that ${r.argo?.app ?? "an app"} is out of date.`,
        facts: [`${apps.length} apps`, `${good} healthy`, r.argo ? `app ${r.argo.app}` : "app"],
        camera: frame(at(sysIds.repo(deployRepo), st("argocd")), { elevation: 0.48, padding: 1.3 }),
        highlight: leg("detect").focus,
        flow: { name: "gitops", leg: "detect" },
        dwell: 9,
      },
      {
        id: "sync",
        title: "7 · Argo syncs the cluster",
        body: `Argo applies the new desired state to the ${flow.targetNs ?? "app's"} namespace${flow.targetNode ? ` on ${flow.targetNode}` : ""}. Kubernetes starts a new pod with the new image and retires the old one.`,
        facts: [flow.targetNs ? `ns ${flow.targetNs}` : "namespace", flow.targetNode ?? "node", `synced ${clock(r.argo?.syncedAt)}`],
        camera: frame(at(st("argocd"), ...(nsId ? [nsId] : [])), { elevation: 0.6, padding: 1.2 }),
        highlight: leg("sync").focus,
        flow: { name: "gitops", leg: "sync" },
        dwell: 9,
      },
      {
        id: "pull",
        title: "8 · The node pulls from Harbor",
        body: `The kubelet on ${flow.targetNode ?? "the node"} pulls the image from Harbor over the LAN — the same place it gets cached Docker Hub and GHCR images from.`,
        facts: [r.image?.repo ?? "image", bytes(r.image?.sizeBytes)],
        camera: frame(at(st("harbor"), ...(nsId ? [nsId] : [])), { elevation: 0.66, padding: 1.15 }),
        highlight: leg("pull").focus,
        flow: { name: "gitops", leg: "pull" },
        dwell: 8,
      },
      {
        id: "live",
        title: "9 · Live",
        body: `${r.commit ? `From commit to running took ${dur(total)}. ` : ""}No one ran kubectl or SSH'd anywhere: the git history is the deployment log. Every arrow on this tour was built from what Forgejo, Harbor and Argo CD reported.`,
        facts: [Number.isFinite(total) ? `commit → live ${dur(total)}` : "live", `captured ${clock(systems.capturedAt)}`],
        camera: frame(at(...(target ? [target] : []), ...(nsId ? [nsId] : [])), { elevation: 0.7, padding: 1.4, minDist: 26 }),
        highlight: [...(nsId ? [nsId] : []), ...(target ? [target] : [])],
        dwell: 10,
      },
    ];
  },
};
