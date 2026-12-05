"use client";

import { useState } from "react";

export function CopyBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="overflow-hidden rounded-xl border border-ink bg-ink">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
        <span className="text-xs font-semibold tracking-wide text-cream/70 uppercase">{label}</span>
        <button
          className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-cream hover:bg-white/20"
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="max-h-72 overflow-auto p-4 font-mono text-xs leading-relaxed text-cream">{code}</pre>
    </div>
  );
}
