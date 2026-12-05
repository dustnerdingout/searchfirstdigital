"use client";

import { useActionState } from "react";
import { createProjectAction, type FormState } from "./actions";

export function NewProjectForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createProjectAction, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <div>
        <label className="label" htmlFor="domain">Website</label>
        <input className="input" id="domain" name="domain" required placeholder="acmeplumbing.com" />
      </div>
      <div>
        <label className="label" htmlFor="name">Name (optional)</label>
        <input className="input" id="name" name="name" placeholder="Acme Plumbing" />
      </div>
      <button className="btn-primary" disabled={pending}>{pending ? "Adding…" : "Add site"}</button>
      {state.error && <p role="alert" className="text-sm text-bad sm:col-span-3">{state.error}</p>}
    </form>
  );
}
