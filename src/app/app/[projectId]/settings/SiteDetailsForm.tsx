"use client";

import { useActionState } from "react";
import { updateSiteAction, type ActionState } from "../actions";

export function SiteDetailsForm({ projectId, name, domain }: { projectId: string; name: string; domain: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateSiteAction.bind(null, projectId), {});
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div>
          <label className="label" htmlFor="site-domain">Domain</label>
          <input className="input" id="site-domain" name="domain" defaultValue={domain} required autoComplete="off" spellCheck={false} />
        </div>
        <div>
          <label className="label" htmlFor="site-name">Name</label>
          <input className="input" id="site-name" name="name" defaultValue={name} placeholder={domain} />
        </div>
        <button className="btn-ghost" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </div>
      <p className="text-xs text-muted">The lead tracking snippet only accepts leads from the domain saved here.</p>
      {state.error && <p role="alert" className="rounded-xl bg-[#fdecea] px-3 py-2 text-sm text-bad">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-xl bg-[#e8f5ee] px-3 py-2 text-sm text-good">{state.ok}</p>}
    </form>
  );
}
