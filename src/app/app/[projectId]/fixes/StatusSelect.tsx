"use client";

import { useTransition } from "react";
import { setFixStatusAction } from "../actions";

const OPTIONS: [string, string][] = [
  ["open", "To do"],
  ["working", "Working on it"],
  ["ready", "Ready to check"],
  ["ignored", "Won't fix"],
];

export function StatusSelect({ projectId, rule, status, label }: { projectId: string; rule: string; status: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label={`Status for ${label}`}
      className="input w-auto py-1.5 pr-8 text-sm disabled:opacity-60"
      defaultValue={status}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value;
        start(() => setFixStatusAction(projectId, rule, next));
      }}
    >
      {OPTIONS.map(([v, l]) => (
        <option key={v} value={v}>{l}</option>
      ))}
    </select>
  );
}
