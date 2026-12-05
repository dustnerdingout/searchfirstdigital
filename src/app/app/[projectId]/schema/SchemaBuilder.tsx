"use client";

import { useMemo, useState, useTransition } from "react";
import { SCHEMA_DEFS, SCHEMA_TYPES, type SchemaType } from "@/lib/schema/definitions";
import { generateJsonLd, toScriptTag, type FormValues } from "@/lib/schema/generate";
import { validateJsonLd, validateJsonLdText, type SchemaFinding } from "@/lib/schema/validate";
import { saveSchemaAction } from "../actions";

const LEVEL_TONE: Record<SchemaFinding["level"], string> = {
  error: "bg-[#fdecea] text-bad",
  warning: "bg-[#fdf5e6] text-[#8a5a0b]",
  info: "bg-[#f2f2f5] text-ink-soft",
};

function Findings({ findings }: { findings: SchemaFinding[] }) {
  if (findings.length === 0) return <p className="rounded-lg bg-[#e8f5ee] px-3 py-2 text-sm text-good">No problems found.</p>;
  return (
    <ul className="space-y-1.5">
      {findings.map((f, i) => (
        <li key={i} className={`rounded-lg px-3 py-2 text-sm ${LEVEL_TONE[f.level]}`}>
          <strong className="capitalize">{f.level}</strong> · {f.type}: {f.message}
        </li>
      ))}
    </ul>
  );
}

export function SchemaBuilder({ projectId, defaults }: { projectId: string; defaults: FormValues }) {
  const [type, setType] = useState<SchemaType>("Organization");
  const [values, setValues] = useState<Record<SchemaType, FormValues>>(() =>
    Object.fromEntries(SCHEMA_TYPES.map((t) => [t, { ...defaults }])) as Record<SchemaType, FormValues>,
  );
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [pasted, setPasted] = useState("");

  const def = SCHEMA_DEFS[type];
  const current = values[type];
  const jsonLd = useMemo(() => generateJsonLd(type, current), [type, current]);
  const findings = useMemo(() => validateJsonLd(jsonLd), [jsonLd]);
  const tag = useMemo(() => toScriptTag(jsonLd), [jsonLd]);
  const pastedResult = useMemo(() => (pasted.trim() ? validateJsonLdText(pasted) : null), [pasted]);

  const set = (key: string, value: string) => {
    setSaved(null);
    setValues((v) => ({ ...v, [type]: { ...v[type], [key]: value } }));
  };

  return (
    <div className="space-y-10">
      <section>
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Schema type">
          {SCHEMA_TYPES.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={t === type}
              onClick={() => { setType(t); setSaved(null); }}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${t === type ? "border-ink bg-ink text-cream" : "border-line bg-paper text-ink-soft hover:border-ink"}`}
            >
              {SCHEMA_DEFS[t].label}
            </button>
          ))}
        </div>
        <p className="mb-4 text-sm text-ink-soft">{def.description}</p>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card space-y-4 p-5">
            {def.fields.map((f) => (
              <div key={f.key}>
                <label className="label flex items-center gap-2" htmlFor={`f-${f.key}`}>
                  {f.label}
                  {f.level === "required" && <span className="text-xs font-semibold text-orange-deep">required</span>}
                  {f.level === "recommended" && <span className="text-xs text-muted">recommended</span>}
                </label>
                {f.kind === "textarea" || f.kind === "list" ? (
                  <textarea
                    id={`f-${f.key}`}
                    className="input min-h-20"
                    value={current[f.key] ?? ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                ) : (
                  <input
                    id={`f-${f.key}`}
                    className="input"
                    type={f.kind === "number" ? "number" : f.kind === "email" ? "email" : f.kind === "url" ? "url" : "text"}
                    value={current[f.key] ?? ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                )}
                {f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}
              </div>
            ))}
          </div>

          <div className="space-y-4 lg:sticky lg:top-6 lg:h-fit">
            <div className="overflow-hidden rounded-xl border border-ink bg-ink">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                <span className="text-xs font-semibold tracking-wide text-cream/70 uppercase">Paste into the page head</span>
                <div className="flex gap-2">
                  <button
                    className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-cream hover:bg-white/20"
                    onClick={async () => {
                      await navigator.clipboard.writeText(tag);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                  >
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <button
                    className="rounded-md bg-orange px-2.5 py-1 text-xs font-semibold text-white hover:bg-orange-deep disabled:opacity-60"
                    disabled={saving}
                    onClick={() =>
                      startSaving(async () => {
                        const res = await saveSchemaAction(projectId, { type, name: current.name || type, json: JSON.stringify(jsonLd, null, 2) });
                        setSaved(res.error ?? res.ok ?? null);
                      })
                    }
                  >
                    {saving ? "Saving…" : "Save"}
                  </button>
                </div>
              </div>
              <pre className="max-h-[420px] overflow-auto p-4 font-mono text-xs leading-relaxed text-cream">{tag}</pre>
            </div>
            {saved && <p className="text-sm text-good">{saved}</p>}
            <Findings findings={findings} />
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-1 font-display text-xl font-semibold">Check existing markup</h2>
        <p className="mb-3 text-sm text-ink-soft">Paste JSON-LD (with or without the script tag) from any page to check it.</p>
        <div className="grid gap-4 lg:grid-cols-2">
          <textarea className="input min-h-48 font-mono text-xs" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder='<script type="application/ld+json">{ ... }</script>' />
          <div>{pastedResult && <Findings findings={pastedResult.findings} />}</div>
        </div>
      </section>
    </div>
  );
}
