"use client";

import { useActionState } from "react";
import { syncGoogleAction, type ActionState } from "../actions";

export function SyncForm({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(syncGoogleAction.bind(null, projectId), {});
  return (
    <form action={action} className="space-y-2">
      <button className="btn-primary" disabled={pending}>{pending ? "Pulling data…" : "Sync last 90 days"}</button>
      {state.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
      {state.ok && <p className="text-sm text-good">{state.ok}</p>}
    </form>
  );
}
