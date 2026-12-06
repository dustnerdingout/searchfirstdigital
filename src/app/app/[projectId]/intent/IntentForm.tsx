"use client";

import { useActionState } from "react";
import { buildIntentMapAction, type ActionState } from "../actions";

export function IntentForm({ projectId, hasGsc, hint }: { projectId: string; hasGsc: boolean; hint?: React.ReactNode }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(buildIntentMapAction.bind(null, projectId), {});
  return (
    <form action={action} className="card grid gap-4 p-5 md:grid-cols-2">
      <div>
        <label className="label" htmlFor="seed">Main service or topic</label>
        <input className="input" id="seed" name="seed" required placeholder="water heater repair" />
      </div>
      <div>
        <label className="label" htmlFor="location">Location (optional)</label>
        <input className="input" id="location" name="location" placeholder="Austin TX" />
      </div>
      <div>
        <label className="label" htmlFor="keywords">Your own keywords (optional)</label>
        <textarea className="input min-h-24" id="keywords" name="keywords" placeholder={"tankless water heater install\nwater heater leaking from top"} />
      </div>
      <div>
        <label className="label" htmlFor="brand">Brand names (optional)</label>
        <textarea className="input min-h-24" id="brand" name="brand" placeholder="Acme Plumbing" />
        <p className="mt-1 text-xs text-muted">Brand searches get marked navigational and point to your about page.</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
        <div className="space-y-1 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="deep" className="accent-[#fb6942]" /> Deep expansion (a to z modifiers, slower)
          </label>
          <p className="text-xs text-muted">
            {hasGsc ? "Your Search Console queries will be blended in as real demand." : "Tip: connect Search Console to weight clusters by real impressions."}
          </p>
        </div>
        <button className="btn-primary" disabled={pending}>{pending ? "Pulling live searches…" : "Build intent map"}</button>
      </div>
      {state.error && <p role="alert" className="text-sm text-bad md:col-span-2">{state.error}</p>}
      {hint ? <p className="text-sm text-muted md:col-span-2">{hint}</p> : null}
    </form>
  );
}
