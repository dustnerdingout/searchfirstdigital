import Link from "next/link";
import { Logo, Mark } from "@/components/Logo";
import { currentUser } from "@/lib/auth/session";

const PILLARS = [
  {
    n: "01",
    title: "Intent driven architecture",
    body: "Start from how people search. We expand your service with live Google suggestions and your Search Console data, sort every query by intent, and group them into pages with URLs, titles and navigation.",
    example: "“water heater repair” becomes 14 pages: emergency repair, tankless install, cost guide, an Austin location page and more.",
  },
  {
    n: "02",
    title: "Dual engine visibility",
    body: "One crawl checks what Google needs (speed, rendering, internal links, robots, canonicals) and what AI engines need (crawler access, JSON-LD, entity clarity, answerable content).",
    example: "Catches the robots.txt line that quietly blocks ChatGPT and the missing LocalBusiness schema on your contact page.",
  },
  {
    n: "03",
    title: "Omnichannel query intelligence",
    body: "Put Search Console, Google Ads, map pack and YouTube search terms in one table. See where paid converts with no organic page, where you pay for clicks you already win, and local and video gaps.",
    example: "“tankless water heater cost” converts at 9% in Ads and you have no page for it. That's your next article.",
  },
  {
    n: "04",
    title: "Revenue attribution",
    body: "Tie queries, AI citations and landing pages to leads and sales. GA4 conversions get split across the queries that drove them, and a light snippet tags leads from ChatGPT, Perplexity and Gemini.",
    example: "Your top ranking keyword produced zero leads. A page ranking 6th produced $18k. Now you know which to report.",
  },
];

export default async function Home() {
  const user = await currentUser();
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex h-20 w-full max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="flex items-center gap-3 text-sm">
          {user ? (
            <Link href="/app" className="btn-dark">Open workspace</Link>
          ) : (
            <>
              <Link href="/login" className="font-semibold text-ink hover:text-orange-deep">Log in</Link>
              <Link href="/signup" className="btn-primary">Start free</Link>
            </>
          )}
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 pb-20 lg:grid-cols-[1.2fr_1fr] lg:pt-20">
          <div>
            <p className="eyebrow mb-4">Organic growth, search first</p>
            <h1 className="font-display text-5xl leading-[1.02] font-extrabold tracking-tight text-ink sm:text-6xl">
              Build the site people are <span className="text-orange">already searching</span> for.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-soft">
              Map real demand, fix what blocks Google and AI engines, find gaps across paid, local and video, and prove which
              queries bring in revenue. One workspace, four pillars.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={user ? "/app" : "/signup"} className="btn-primary px-6 py-3 text-base">
                {user ? "Open workspace" : "Audit your site free"}
              </Link>
              <a href="#pillars" className="btn-ghost px-6 py-3 text-base">See how it works</a>
            </div>
          </div>
          <HeroPanel />
        </section>

        <section id="pillars" className="border-y border-line bg-paper">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <p className="eyebrow mb-3">The four pillars</p>
            <h2 className="max-w-2xl font-display text-4xl font-bold tracking-tight">Rankings are a means. Revenue is the point.</h2>
            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-2">
              {PILLARS.map((p) => (
                <article key={p.n} className="bg-paper p-8">
                  <p className="font-display text-sm font-bold text-orange">{p.n}</p>
                  <h3 className="mt-2 font-display text-2xl font-bold">{p.title}</h3>
                  <p className="mt-3 text-ink-soft">{p.body}</p>
                  <p className="mt-5 border-l-2 border-orange pl-4 text-sm text-ink">{p.example}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <div className="grid gap-10 md:grid-cols-3">
            {[
              ["Connect", "Sign in with Google for Search Console and GA4, or drop in CSV exports from Ads, your rank tracker and YouTube Studio."],
              ["Diagnose", "Run the crawl, build an intent map for each core service, and let the query matrix flag every cross channel gap."],
              ["Prove it", "Install the lead snippet. Within a week you see which queries, pages and AI answers turn into real leads."],
            ].map(([t, b], i) => (
              <div key={t}>
                <span className="grid size-10 place-items-center rounded-full bg-ink font-display font-bold text-cream">{i + 1}</span>
                <h3 className="mt-4 font-display text-xl font-bold">{t}</h3>
                <p className="mt-2 text-ink-soft">{b}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-ink">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-16 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <Mark size={56} tone="light" />
              <h2 className="font-display text-3xl font-bold text-cream">Put search first.</h2>
            </div>
            <Link href={user ? "/app" : "/signup"} className="btn-primary px-6 py-3 text-base">
              {user ? "Open workspace" : "Create a free account"}
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted">
        <Logo size={26} />
        <div className="flex items-center gap-5">
          <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          <Link href="/terms" className="hover:text-ink">Terms</Link>
          <p>© {new Date().getFullYear()} Search First Digital</p>
        </div>
      </footer>
    </div>
  );
}

function HeroPanel() {
  const rows = [
    { q: "tankless water heater cost", tag: "Paid winner, no page", tone: "bg-orange-wash text-orange-deep" },
    { q: "water heater repair near me", tag: "Map pack #7", tone: "bg-[#fbf1dc] text-[#8a5d05]" },
    { q: "how to flush a water heater", tag: "No video", tone: "bg-[#f1ece4] text-ink-soft" },
    { q: "emergency water heater repair", tag: "$18,400 revenue", tone: "bg-[#e5f4ec] text-good" },
  ];
  return (
    <div className="card relative p-6 shadow-[0_30px_60px_-30px_rgba(23,30,32,0.35)]">
      <div className="mb-5 flex items-center justify-between">
        <p className="font-display font-bold">acmeplumbing.com</p>
        <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-cream">Score 82</span>
      </div>
      <div className="mb-5 grid grid-cols-4 gap-2 text-center">
        {[["Tech", 88], ["Content", 79], ["Schema", 71], ["AI", 90]].map(([l, v]) => (
          <div key={l} className="rounded-lg bg-cream py-2">
            <p className="font-display text-xl font-bold">{v}</p>
            <p className="text-[0.65rem] font-semibold tracking-wide text-muted uppercase">{l}</p>
          </div>
        ))}
      </div>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.q} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5 text-sm">
            <span className="truncate font-medium">{r.q}</span>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${r.tone}`}>{r.tag}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
