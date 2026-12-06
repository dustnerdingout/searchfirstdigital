"use client";

import { useActionState } from "react";
import { deleteKeyAction, saveKeyAction, type AccountState } from "./actions";
import type { EngineId } from "@/lib/mentions/engines";

export function KeyForm({ provider, name, saved, placeholder }: { provider: EngineId; name: string; saved?: string; placeholder: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(saveKeyAction.bind(null, provider), {});
  return (
    <div>
      <form action={action} className="flex flex-wrap gap-2">
        <input
          className="input min-w-0 flex-1 font-mono text-sm"
          name="key"
          type="password"
          autoComplete="off"
          aria-label={`${name} API key`}
          placeholder={saved ? `Saved key ending in ${saved}. Paste a new one to replace it.` : placeholder}
        />
        <button className="btn-dark px-4 py-2" disabled={pending}>{pending ? "Checking…" : "Save"}</button>
        {saved && (
          <button formAction={deleteKeyAction.bind(null, provider)} className="btn-ghost px-4 py-2">Remove</button>
        )}
      </form>
      {state.error && <p role="alert" className="mt-2 text-sm text-bad">{state.error}</p>}
      {state.ok && <p role="status" className="mt-2 text-sm text-good">{state.ok}</p>}
    </div>
  );
}
