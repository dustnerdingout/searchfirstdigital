"use client";

import { useActionState } from "react";
import { startMentionRunAction, type ActionState } from "../actions";

export function MentionForm({ projectId, brand, questions, engines }: { projectId: string; brand: string; questions: string; engines: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(startMentionRunAction.bind(null, projectId), {});
  return (
    <form action={action} className="card grid gap-4 p-5">
      <div>
        <label className="label" htmlFor="brand">Business name</label>
        <input className="input" id="brand" name="brand" defaultValue={brand} placeholder="Acme Plumbing" />
        <p className="mt-1 text-xs text-muted">Add other names people use, separated by commas, like &quot;Acme Plumbing, Acme&quot;.</p>
      </div>
      <div>
        <label className="label" htmlFor="questions">Questions your customers ask, one per line (up to 10)</label>
        <textarea
          className="input min-h-36"
          id="questions"
          name="questions"
          defaultValue={questions}
          placeholder={"Who is the best plumber in Austin?\nWho can install a tankless water heater in Austin?\nWhat's a reliable emergency plumber near Round Rock?"}
        />
        <p className="mt-1 text-xs text-muted">Write them the way a customer would type them into ChatGPT, without your business name.</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Asks {engines} using your API keys.</p>
        <button className="btn-primary px-5 py-2.5" disabled={pending}>{pending ? "Starting…" : "Run check"}</button>
      </div>
      {state.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
    </form>
  );
}
