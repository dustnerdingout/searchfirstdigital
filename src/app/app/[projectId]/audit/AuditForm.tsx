"use client";

import { useActionState } from "react";
import { startAuditAction, type ActionState } from "../actions";

export function AuditForm({ projectId, domain, hint }: { projectId: string; domain: string; hint?: React.ReactNode }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(startAuditAction.bind(null, projectId), {});
  return (
    <form action={action} className="card mb-8 p-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_160px_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="startUrl">Start URL</label>
          <input className="input" id="startUrl" name="startUrl" defaultValue={`https://${domain}/`} />
        </div>
        <div>
          <label className="label" htmlFor="maxPages">Max pages</label>
          <select className="input" id="maxPages" name="maxPages" defaultValue="50">
            <option value="25">25</option>
            <option value="50">50</option>
            <option value="100">100</option>
            <option value="300">300</option>
          </select>
        </div>
        <button className="btn-primary px-5 py-2.5" disabled={pending}>{pending ? "Starting…" : "Run audit"}</button>
      </div>
      {state.error ? <p role="alert" className="mt-3 text-sm text-bad">{state.error}</p> : null}
      {hint ? <p className="mt-3 text-sm text-muted">{hint}</p> : null}
    </form>
  );
}
