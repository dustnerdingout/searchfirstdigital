"use client";

import { useActionState } from "react";
import { importCsvAction, type ActionState } from "../actions";

export function ImportForm({ projectId, kinds }: { projectId: string; kinds: { key: string; label: string; how: string }[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(importCsvAction.bind(null, projectId), {});
  return (
    <form action={action} className="card space-y-4 p-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_220px_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="file">CSV export</label>
          <input className="input file:mr-3 file:rounded-md file:border-0 file:bg-ink file:px-3 file:py-1 file:text-xs file:font-semibold file:text-cream" id="file" name="file" type="file" accept=".csv,text/csv" required />
        </div>
        <div>
          <label className="label" htmlFor="kind">Source</label>
          <select className="input" id="kind" name="kind" defaultValue="auto">
            <option value="auto">Detect automatically</option>
            {kinds.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
          </select>
        </div>
        <button className="btn-primary" disabled={pending}>{pending ? "Importing…" : "Import"}</button>
      </div>
      {state.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
      {state.ok && <p className="text-sm text-good">{state.ok}</p>}
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-ink-soft">Where do I get these files?</summary>
        <ul className="mt-2 space-y-2">
          {kinds.map((k) => (
            <li key={k.key}><strong>{k.label}:</strong> <span className="text-ink-soft">{k.how}</span></li>
          ))}
        </ul>
      </details>
    </form>
  );
}
