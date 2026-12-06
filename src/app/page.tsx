import Link from "next/link";
import { SiteCta, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import type { Metadata } from "next";
import { appUrl } from "@/lib/google/oauth";
import { pageMeta, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Search First Digital: SEO and AI Search Audit Tool",
  description: SITE_DESCRIPTION,
  path: "/",
  absoluteTitle: true,
});

const FEATURES = [
  {
    label: "Plan",
    title: "Pages built from real searches",
    body: "Start from how people search. We expand each service with live Google suggestions and your Search Console data, sort every query by intent, and group them into pages with URLs, titles and navigation.",
    example: "“water heater repair” becomes 14 pages: emergency repair, tankless install, a cost guide, an Austin location page and more.",
  },
  {
    label: "Fix",
    title: "Visible to Google and AI answers",
    body: "One crawl checks what Google needs (speed, rendering, internal links, robots, canonicals) and what AI engines need (crawler access, structured data, clear entities, answerable content).",
    example: "Catches the robots.txt line that quietly blocks ChatGPT, and the missing LocalBusiness schema on your contact page.",
  },
  {
    label: "Find",
    title: "Every channel in one table",
    body: "Search Console, Google Ads, map pack and YouTube search terms side by side. See where paid converts with no organic page, where you pay for clicks you already win, and where local and video fall short.",
    example: "“tankless water heater cost” converts at 9% in Ads and you have no page for it. That is your next article.",
  },
  {
    label: "Prove",
    title: "Revenue, not just rankings",
    body: "Tie queries, AI citations and landing pages to leads and sales. GA4 conversions are split across the queries that drove them, and a light snippet tags leads from ChatGPT, Perplexity and Gemini.",
    example: "Your top ranking keyword produced zero leads. A page ranking sixth produced $18k. Now you know which one to report.",
  },
];

const STEPS = [
  ["Connect", "Sign in with Google for Search Console and GA4, or upload CSV exports from Ads, your rank tracker and YouTube Studio."],
  ["Diagnose", "Run the crawl, build an intent map for each core service, and let the query table flag every gap across channels."],
  ["Prove it", "Install the lead snippet. Within a week you see which queries, pages and AI answers turn into real leads."],
];

export default function Home() {
  const cta = { href: "/signup", label: "Audit your site free" };
  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    url: appUrl(),
    description: SITE_DESCRIPTION,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Free account" },
    publisher: { "@id": `${appUrl()}/#organization` },
  };
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }} />

      <main className="flex-1">
        {/* Hero */}
        <section className="px-5 pt-20 pb-16 text-center sm:pt-28">
          <p className="eyebrow">SEO and AI search, in one workspace</p>
          <h1 className="mx-auto mt-4 max-w-4xl text-[2.75rem] leading-[1.04] font-semibold tracking-[-0.04em] text-balance text-ink sm:text-7xl">
            Build the site people are already searching for.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-ink-soft sm:text-xl">
            Map real demand, fix what blocks Google and AI engines, find gaps across paid, local and video, and see which
            queries actually bring in revenue.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            <Link href={cta.href} className="btn-primary px-6 py-3 text-base">{cta.label}</Link>
            <Link href="/how-it-works" className="text-base font-medium text-ink transition-colors hover:text-orange-deep">
              See how it works <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <section className="px-5 pb-24 sm:pb-32">
          <ProductPreview />
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-16 bg-mist px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">Rankings are a means. Revenue is the point.</h2>
              <p className="mt-5 text-lg text-ink-soft">Four tools that work from the same data, so every fix ties back to a search and every search ties back to money.</p>
            </div>
            <div className="mt-16 grid gap-5 md:grid-cols-2">
              {FEATURES.map((f) => (
                <article key={f.label} className="flex flex-col rounded-3xl bg-white p-8 sm:p-10">
                  <p className="text-sm font-semibold text-orange-deep">{f.label}</p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">{f.title}</h3>
                  <p className="mt-3 leading-relaxed text-ink-soft">{f.body}</p>
                  <div className="mt-auto pt-8">
                    <div className="rounded-2xl bg-mist px-5 py-4">
                      <p className="text-xs font-medium text-muted">For example</p>
                      <p className="mt-1 text-sm leading-relaxed text-ink">{f.example}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <div className="mt-12 text-center">
              <Link href="/features" className="text-base font-medium text-ink transition-colors hover:text-orange-deep">
                Explore all features <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-16 px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <h2 className="max-w-xl text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">From raw data to clear decisions.</h2>
            <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map(([title, body], i) => (
                <li key={title} className="border-t border-ink pt-6">
                  <p className="text-sm text-muted">Step {i + 1}</p>
                  <h3 className="mt-2 text-xl font-semibold tracking-[-0.01em]">{title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{body}</p>
                </li>
              ))}
            </ol>
            <div className="mt-12">
              <Link href="/how-it-works" className="text-base font-medium text-ink transition-colors hover:text-orange-deep">
                See the full walkthrough <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        <SiteCta />
      </main>

      <SiteFooter />
    </div>
  );
}

/** A quiet, product style preview of the workspace. Illustrative sample data. */
function ProductPreview() {
  const nav = ["Overview", "Intent map", "Site audit", "Schema", "Query intel", "Revenue"];
  const scores: [string, number][] = [["Overall", 82], ["Technical", 88], ["Content", 79], ["AI readiness", 90]];
  const rows: { q: string; signal: string; value: string; dot: string }[] = [
    { q: "emergency water heater repair", signal: "Organic, position 6", value: "$18,400", dot: "bg-good" },
    { q: "tankless water heater cost", signal: "Converts in Ads, no page", value: "Opportunity", dot: "bg-orange" },
    { q: "water heater repair near me", signal: "Map pack, position 7", value: "$6,250", dot: "bg-warn" },
    { q: "how to flush a water heater", signal: "No video result", value: "Opportunity", dot: "bg-orange" },
  ];
  return (
    <div className="mx-auto max-w-5xl">
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_2px_4px_rgba(0,0,0,0.02),0_24px_64px_-24px_rgba(0,0,0,0.18)]">
        <div className="flex items-center gap-2 border-b border-line bg-mist/70 px-4 py-3">
          <span className="size-3 rounded-full bg-[#dcdce0]" />
          <span className="size-3 rounded-full bg-[#dcdce0]" />
          <span className="size-3 rounded-full bg-[#dcdce0]" />
          <span className="mx-auto rounded-md bg-white px-3 py-1 text-xs text-muted">searchfirstdigital.com/app</span>
        </div>
        <div className="grid grid-cols-1 text-left md:grid-cols-[200px_1fr]">
          <aside className="hidden border-r border-line p-4 md:block">
            <p className="px-2 text-xs text-muted">acmeplumbing.com</p>
            <ul className="mt-3 space-y-0.5 text-sm">
              {nav.map((n, i) => (
                <li key={n} className={`rounded-lg px-2 py-1.5 ${i === 0 ? "bg-mist font-medium text-ink" : "text-ink-soft"}`}>{n}</li>
              ))}
            </ul>
          </aside>
          <div className="min-w-0 p-5 sm:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-lg font-semibold tracking-tight">Overview</p>
              <p className="text-xs text-muted">Last 28 days</p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {scores.map(([label, v]) => (
                <div key={label} className="rounded-xl border border-line p-4">
                  <p className="text-xs text-muted">{label}</p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight">{v}</p>
                  <div className="mt-3 h-1 rounded-full bg-[#ececf0]">
                    <div className="h-1 rounded-full bg-ink" style={{ width: `${v}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 overflow-hidden rounded-xl border border-line">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <p className="text-sm font-medium">Top queries</p>
                <p className="text-xs text-muted">Revenue attributed</p>
              </div>
              <ul className="divide-y divide-line text-sm">
                {rows.map((r) => (
                  <li key={r.q} className="flex items-center gap-3 px-4 py-3">
                    <span className={`size-2 shrink-0 rounded-full ${r.dot}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-ink">{r.q}</span>
                      <span className="block truncate text-xs text-muted sm:hidden">{r.signal}</span>
                    </span>
                    <span className="hidden w-48 shrink-0 text-ink-soft sm:block">{r.signal}</span>
                    <span className={`w-24 shrink-0 text-right tabular-nums ${r.value === "Opportunity" ? "text-orange-deep" : "text-ink"}`}>{r.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
