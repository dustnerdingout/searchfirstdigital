import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { CREDIT_PACKS, FOUNDER, LIMITS, billingSummary, describeLedger, founderSpotsLeft, ledger } from "@/lib/billing/credits";
import { fmt } from "@/components/ui";

export const metadata: Metadata = { title: "Billing", robots: { index: false } };

export default async function BillingPage() {
  const user = await requireUser();
  const [s, rows, spots] = await Promise.all([billingSummary(user.id), ledger(user.id), founderSpotsLeft()]);
  const plan = s.founder ? "Founder" : s.credits > 0 ? "Credits" : "Free";

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/app" className="text-sm text-ink-soft hover:text-ink">← All sites</Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Billing</h1>

      {!s.enforced && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl bg-orange-wash px-5 py-4 text-sm text-orange-deep">
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-orange" aria-hidden="true" />
          <p>
            Everything is free and unlimited during the beta. Your usage still shows below so you can see what it would cost. We&apos;ll
            email you at least 14 days before paid plans start.
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Plan" value={plan} note={s.founder ? "Unlimited, for life" : "No monthly bill"} />
        <Stat label="Credits" value={String(s.credits)} note={`1 runs a ${LIMITS.maxPages} page audit`} />
        <Stat
          label="Free this month"
          value={s.founder ? "Unlimited" : `${s.freeAuditsLeft} ${s.freeAuditsLeft === 1 ? "audit" : "audits"} · ${s.freeMapsLeft} ${s.freeMapsLeft === 1 ? "map" : "maps"}`}
          note={`Resets ${s.resets}${s.maps > 0 ? ` · ${s.maps} paid maps` : ""}`}
        />
      </div>

      <section className="card mt-8 p-6">
        <h2 className="text-lg font-semibold">Buy credits</h2>
        <p className="mt-1 text-sm text-ink-soft">One time purchases. 1 credit runs one full audit of up to 300 pages. Credits never expire and work on as many sites as you want.</p>
        <ul className="mt-5 divide-y divide-line rounded-2xl border border-line">
          {CREDIT_PACKS.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-3.5">
              <div>
                <p className="font-medium">{p.name} <span className="font-normal text-muted">· {p.credits} credits</span></p>
                <p className="text-sm text-ink-soft">{p.note}</p>
              </div>
              <div className="flex shrink-0 items-center gap-4">
                <span className="text-lg font-semibold tabular-nums">${p.price}</span>
                <span className="rounded-full border border-line px-3 py-1.5 text-xs text-muted">After the beta</span>
              </div>
            </li>
          ))}
        </ul>
        {!s.founder && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink px-5 py-4 text-white">
            <div>
              <p className="font-medium">Founder deal · ${FOUNDER.price} once</p>
              <p className="text-sm text-white/70">Unlimited everything, for life. {spots} of {FOUNDER.spots} spots left.</p>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs">Beta users get first access</span>
          </div>
        )}
        <p className="mt-4 text-sm text-muted">
          Unused packs and the founder deal are refundable within 14 days. <Link href="/refunds" className="underline underline-offset-2 hover:text-ink">Refund policy</Link>
        </p>
      </section>

      <section className="card mt-8 overflow-x-auto">
        <h2 className="px-6 pt-6 text-lg font-semibold">History</h2>
        {rows.length === 0 ? (
          <p className="px-6 pt-2 pb-6 text-sm text-ink-soft">Nothing yet. Audits and intent maps you run show up here.</p>
        ) : (
          <table className="data-table mt-3">
            <thead>
              <tr><th>Date</th><th>What</th><th className="text-right">Change</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{fmt.date(r.created_at)}</td>
                  <td>{describeLedger(r.reason, r.kind)}</td>
                  <td className="text-right tabular-nums text-muted">{change(r.kind, r.delta)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function change(kind: string, delta: number) {
  if (delta === 0) return "free";
  const unit = kind === "credit" ? "credit" : kind === "map" ? "map" : kind === "free_audit" ? "free audit" : "free map";
  return `${delta > 0 ? "+" : ""}${delta} ${unit}${Math.abs(delta) === 1 ? "" : "s"}`;
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-muted">{note}</p>
    </div>
  );
}
