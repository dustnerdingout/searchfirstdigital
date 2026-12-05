import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: string; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">{title}</h1>
        {children && <div className="mt-2 text-ink-soft">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function scoreColor(score: number | null | undefined) {
  if (score == null) return "text-muted";
  if (score >= 80) return "text-good";
  if (score >= 55) return "text-warn";
  return "text-bad";
}

export function ScoreRing({ score, label, size = 96 }: { score: number | null; label: string; size?: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score ?? 0)) / 100;
  const stroke = score == null ? "#c9c2b8" : score >= 80 ? "#1f8a5b" : score >= 55 ? "#c98a12" : "#d23f2a";
  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${label}: ${score ?? "no score"}`}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="#efe8de" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform="rotate(-90 50 50)"
        />
        <text x="50" y="57" textAnchor="middle" className="font-display" fontSize="24" fontWeight="700" fill="#171E20">
          {score ?? "n/a"}
        </text>
      </svg>
      <span className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{label}</span>
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

const BADGE_TONES = {
  orange: "bg-orange-wash text-orange-deep",
  ink: "bg-ink text-cream",
  good: "bg-[#e5f4ec] text-good",
  warn: "bg-[#fbf1dc] text-[#8a5d05]",
  bad: "bg-[#fbe6e2] text-bad",
  plain: "bg-[#f1ece4] text-ink-soft",
} as const;

export function Badge({ children, tone = "plain" }: { children: ReactNode; tone?: keyof typeof BADGE_TONES }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE_TONES[tone]}`}>{children}</span>;
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      {children && <div className="mt-2 max-w-md text-sm text-ink-soft">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "plain", children }: { tone?: "plain" | "bad" | "good"; children: ReactNode }) {
  const cls =
    tone === "bad" ? "border-bad/30 bg-[#fbe6e2] text-bad" : tone === "good" ? "border-good/30 bg-[#e5f4ec] text-good" : "border-line bg-paper text-ink-soft";
  return <div className={`rounded-lg border px-4 py-3 text-sm ${cls}`}>{children}</div>;
}

export const fmt = {
  int: (n: number) => Math.round(n).toLocaleString("en-US"),
  money: (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }),
  pct: (n: number) => `${(n * 100).toFixed(1)}%`,
  pos: (n: number | null | undefined) => (n == null ? "n/a" : n.toFixed(1)),
  date: (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
};
