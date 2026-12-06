import type { Metadata } from "next";
import { getGoogleConnection } from "@/lib/data/insights";
import { accessTokenFor, googleConfigured, redirectUri } from "@/lib/google/oauth";
import { listGa4Properties, listGscSites } from "@/lib/google/data";
import { Badge, Notice, PageHeader, fmt } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteProjectAction, disconnectGoogleAction, setGooglePropertiesAction } from "../actions";
import { loadProject } from "../data";
import { SyncForm } from "./SyncForm";
import { SiteDetailsForm } from "./SiteDetailsForm";

// Server actions on this page (crawls, Google pulls, imports) can run long.
export const maxDuration = 300;

export const metadata: Metadata = { title: "Settings" };

const GOOGLE_MESSAGES: Record<string, { tone: "good" | "bad"; text: string }> = {
  connected: { tone: "good", text: "Google connected. Pick your Search Console site and GA4 property below." },
  denied: { tone: "bad", text: "Google access was not granted." },
  failed: { tone: "bad", text: "Google sign in failed. Try again." },
  state: { tone: "bad", text: "The sign in link expired. Try again." },
};

export default async function SettingsPage({ params, searchParams }: PageProps<"/app/[projectId]/settings">) {
  const { projectId } = await params;
  const { google, error } = await searchParams;
  const project = await loadProject(projectId);
  const conn = await getGoogleConnection(project.id);

  let sites: string[] = [];
  let properties: { id: string; name: string }[] = [];
  let loadError: string | null = null;
  if (conn) {
    try {
      const token = await accessTokenFor(conn.refresh_token);
      [sites, properties] = await Promise.all([listGscSites(token), listGa4Properties(token).catch(() => [])]);
    } catch (e) {
      loadError = e instanceof Error ? e.message : "Could not reach Google.";
    }
  }
  const banner = typeof google === "string" ? GOOGLE_MESSAGES[google] : undefined;
  const guessSite = sites.find((s) => s.includes(project.domain)) ?? "";

  return (
    <>
      <PageHeader eyebrow="Settings" title="Connections and settings" />
      {banner && <div className="mb-6"><Notice tone={banner.tone}>{banner.text}</Notice></div>}

      <section className="card mb-6 p-5">
        <h2 className="font-display text-lg font-semibold">Site details</h2>
        <p className="mb-4 text-sm text-ink-soft">Fix a misspelled domain or rename the site. Past audits, maps, imports and leads stay as they are.</p>
        <SiteDetailsForm projectId={project.id} name={project.name} domain={project.domain} />
      </section>

      <section className="card mb-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">Google Search Console and GA4</h2>
            <p className="text-sm text-ink-soft">Read only access. Pulls queries, pages, landing page conversions and revenue.</p>
          </div>
          {conn ? <Badge tone="good">Connected {fmt.date(conn.connected_at)}</Badge> : <Badge>Not connected</Badge>}
        </div>

        {!googleConfigured() ? (
          <Notice>
            Google sign in isn&apos;t set up on this server yet. Add <code className="font-mono">GOOGLE_CLIENT_ID</code> and{" "}
            <code className="font-mono">GOOGLE_CLIENT_SECRET</code> with the redirect URI <code className="font-mono">{redirectUri()}</code>. Until
            then, use CSV imports on the Query intel page.
          </Notice>
        ) : !conn ? (
          <a className="btn-dark" href={`/api/google/connect?project=${project.id}`}>Connect Google</a>
        ) : (
          <div className="space-y-5">
            {loadError && <Notice tone="bad">{loadError} Reconnect if this keeps happening.</Notice>}
            <form action={setGooglePropertiesAction.bind(null, project.id)} className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
              <div>
                <label className="label" htmlFor="gsc">Search Console site</label>
                <select className="input" id="gsc" name="gsc" defaultValue={conn.gsc_property ?? guessSite}>
                  <option value="">None</option>
                  {sites.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="ga4">GA4 property</label>
                <select className="input" id="ga4" name="ga4" defaultValue={conn.ga4_property ?? ""}>
                  <option value="">None</option>
                  {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <SubmitButton className="btn-ghost" pending="Saving…">Save</SubmitButton>
            </form>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <SyncForm projectId={project.id} />
              <form action={disconnectGoogleAction.bind(null, project.id)}>
                <SubmitButton className="text-sm font-semibold text-muted hover:text-bad" pending="Disconnecting…">Disconnect Google</SubmitButton>
              </form>
            </div>
          </div>
        )}
      </section>

      <section className="card mb-6 p-5">
        <h2 className="font-display text-lg font-semibold">Lead tracking key</h2>
        <p className="mb-2 text-sm text-ink-soft">Used by the tracking snippet on the Revenue page. Anyone with the snippet can post leads, so it is not a secret, but it only accepts leads.</p>
        <code className="rounded bg-mist px-2 py-1 font-mono text-sm">{project.lead_key}</code>
      </section>

      <section className="card border-bad/40 p-5">
        <h2 className="font-display text-lg font-semibold text-bad">Delete this site</h2>
        <p className="mb-3 text-sm text-ink-soft">Removes every audit, map, import and lead for {project.domain}. This can&apos;t be undone.</p>
        {error === "confirm" && <p className="mb-2 text-sm text-bad">Type the domain exactly to confirm.</p>}
        <form action={deleteProjectAction.bind(null, project.id)} className="flex flex-wrap gap-2">
          <input className="input max-w-xs" name="confirm" placeholder={project.domain} aria-label="Type the domain to confirm" />
          <SubmitButton className="btn border border-bad text-bad hover:bg-bad hover:text-white" pending="Deleting…">Delete site</SubmitButton>
        </form>
      </section>
    </>
  );
}
