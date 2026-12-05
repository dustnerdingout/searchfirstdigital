import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteCta, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { currentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Intent mapping, a technical and AI readiness audit, a schema builder, cross channel query intelligence and revenue attribution, all from the same data.",
};

const SECTIONS = [
  { id: "intent-map", label: "Intent map" },
  { id: "site-audit", label: "Site audit" },
  { id: "schema", label: "Schema builder" },
  { id: "query-intel", label: "Query intel" },
  { id: "revenue", label: "Revenue" },
];

export default async function FeaturesPage() {
  const user = await currentUser();
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader signedIn={Boolean(user)} active="/features" />

      <main className="flex-1">
        <section className="px-5 pt-20 pb-12 text-center sm:pt-28">
          <p className="eyebrow">Features</p>
          <h1 className="mx-auto mt-4 max-w-4xl text-[2.75rem] leading-[1.04] font-semibold tracking-[-0.04em] text-balance sm:text-7xl">
            Everything you need to grow from search.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-ink-soft sm:text-xl">
            Five tools that share one set of data. Plan pages from real searches, fix what blocks Google and AI engines, find
            gaps across every channel, and see which queries pay.
          </p>
          <nav aria-label="On this page" className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-2">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="rounded-full border border-line px-4 py-2 text-sm text-ink-soft transition-colors hover:border-muted hover:text-ink">
                {s.label}
              </a>
            ))}
          </nav>
        </section>

        <Feature
          id="intent-map"
          label="Plan"
          title="Intent map"
          lead="Start every page from how people actually search, not from a guess about what to call it."
          points={[
            "Expands a service with live Google Autocomplete suggestions, plus your own Search Console queries.",
            "Optional deep mode runs a to z modifiers to surface the long tail.",
            "Sorts every query by intent: transactional, commercial, informational, local or navigational.",
            "Groups related queries into pages and proposes the URL, title, H1, schema type and where each page sits in your navigation.",
            "Add your city and brand names so local and branded searches are sorted correctly.",
          ]}
          visual={<IntentVisual />}
        />

        <Feature
          id="site-audit"
          label="Fix"
          title="Site audit"
          lead="One crawl checks what Google needs and what AI answer engines need, then ranks the fixes by impact."
          points={[
            "Crawls up to 300 pages, following robots.txt the way a search engine would.",
            "Technical checks: errors, broken internal links, redirect chains, noindex, canonicals, response time, mobile viewport, JavaScript rendering, click depth, orphan pages and sitemaps.",
            "Content checks: titles, meta descriptions, H1s, thin pages, image alt text and language tags.",
            "AI readiness: crawler access by name, llms.txt, contact details in page text, question style headings and Open Graph tags.",
            "Google PageSpeed Insights scores on mobile, pulled into the same report.",
          ]}
          visual={<AuditVisual />}
          flip
        >
          <CrawlerTable />
        </Feature>

        <Feature
          id="schema"
          label="Fix"
          title="Schema builder"
          lead="Structured data tells search engines and AI models exactly who you are and what you offer. Fill in a form, copy the code."
          points={[
            "Builds JSON-LD for Organization, LocalBusiness, Service, Product, FAQPage, Article and WebSite.",
            "Marks every field as required or recommended, so nothing important is left out.",
            "Validates as you type and flags missing properties before you publish.",
            "The site audit checks the schema already on your pages and tells you what is broken.",
          ]}
          visual={<SchemaVisual />}
        />

        <Feature
          id="query-intel"
          label="Find"
          title="Query intel"
          lead="Put organic, paid, local and video search terms in one table, and let it point out where money is being left behind."
          points={[
            "Imports Search Console directly, plus CSV exports from Google Ads, your rank tracker and YouTube Studio.",
            "Matches the same query across every channel, so you see the full picture for each search.",
            "Flags six kinds of opportunity automatically, each with a recommended next step.",
          ]}
          visual={<QueryVisual />}
          flip
        >
          <Opportunities />
        </Feature>

        <Feature
          id="revenue"
          label="Prove"
          title="Revenue attribution"
          lead="Rankings are easy to report and hard to bank. This shows which queries, pages and AI answers turn into leads and sales."
          points={[
            "Splits GA4 organic conversions on each landing page across the Search Console queries that drove them.",
            "A small tracking snippet records each lead with its first touch landing page, referrer and UTM tags.",
            "ChatGPT, Perplexity, Gemini, Copilot and Claude referrals show up as their own channels.",
            "Works with any form on your site. Set a value per form, or report a sale from your own code.",
          ]}
          visual={<RevenueVisual />}
        />

        <section className="bg-mist px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <h2 className="max-w-2xl text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">Built on data you already have.</h2>
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Google Search Console", "Queries, clicks, impressions and positions, synced with a Google sign in."],
                ["Google Analytics 4", "Organic conversions and revenue by landing page."],
                ["Google Autocomplete", "Live suggestions that show what people type, in the order they type it."],
                ["PageSpeed Insights", "Real performance scores from Google, run during each audit."],
                ["Google Ads, rank tracker, YouTube", "Upload a CSV export. Columns are detected automatically."],
                ["Your own site", "The crawler and lead snippet collect the rest, straight from your pages."],
              ].map(([t, b]) => (
                <div key={t} className="rounded-3xl bg-white p-7">
                  <h3 className="text-lg font-semibold tracking-tight">{t}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-24 sm:py-32">
          <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1fr_1.4fr]">
            <h2 className="text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">Your data stays yours.</h2>
            <ul className="grid gap-8 sm:grid-cols-2">
              {[
                ["Encrypted Google access", "Google tokens are encrypted at rest. You can disconnect at any time."],
                ["Private by default", "Every page and action checks that the site belongs to you."],
                ["A careful crawler", "It follows robots.txt and never touches private or internal network addresses."],
                ["A locked down lead endpoint", "It only accepts leads from your own domain, with size and rate limits."],
              ].map(([t, b]) => (
                <li key={t} className="border-t border-line pt-5">
                  <h3 className="font-semibold">{t}</h3>
                  <p className="mt-1.5 leading-relaxed text-ink-soft">{b}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <SiteCta signedIn={Boolean(user)} title="See it on your own site." body="Add your site, run the audit and build your first intent map. It's free to start." />
      </main>

      <SiteFooter />
    </div>
  );
}

function Feature({
  id,
  label,
  title,
  lead,
  points,
  visual,
  flip = false,
  children,
}: {
  id: string;
  label: string;
  title: string;
  lead: string;
  points: string[];
  visual: ReactNode;
  flip?: boolean;
  children?: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-16 border-t border-line px-5 py-24 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className={flip ? "lg:order-2" : undefined}>
            <p className="eyebrow">{label}</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">{title}</h2>
            <p className="mt-5 text-lg leading-relaxed text-pretty text-ink-soft">{lead}</p>
            <ul className="mt-8 space-y-3">
              {points.map((p) => (
                <li key={p} className="flex gap-3 leading-relaxed">
                  <Check />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className={`min-w-0 ${flip ? "lg:order-1" : ""}`}>{visual}</div>
        </div>
        {children && <div className="mt-16">{children}</div>}
      </div>
    </section>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 20 20" className="mt-1 size-4 shrink-0 text-orange-deep" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Panel({ title, meta, children }: { title: string; meta?: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl bg-mist p-3 sm:p-4">
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
          <p className="text-sm font-medium">{title}</p>
          {meta && <p className="truncate text-xs text-muted">{meta}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

function IntentVisual() {
  const rows = [
    ["/water-heater-repair", "Transactional", 23],
    ["/tankless-water-heater-cost", "Commercial", 11],
    ["/austin/water-heater-repair", "Local", 9],
    ["/water-heater-leaking", "Informational", 14],
    ["/tankless-vs-tank-water-heater", "Commercial", 6],
  ] as const;
  return (
    <Panel title="water heater repair" meta="Austin TX · 63 queries · 14 pages">
      <ul className="divide-y divide-line text-sm">
        {rows.map(([url, intent, n]) => (
          <li key={url} className="flex items-center gap-4 px-5 py-3.5">
            <span className="min-w-0 flex-1 truncate font-mono text-[0.8rem] text-ink">{url}</span>
            <span className="hidden w-28 shrink-0 text-ink-soft sm:block">{intent}</span>
            <span className="w-20 shrink-0 text-right text-muted tabular-nums">{n} queries</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function AuditVisual() {
  const issues = [
    ["robots.txt blocks OAI-SearchBot", "AI readiness", "High"],
    ["Internal links point to broken pages", "Technical", "High"],
    ["No LocalBusiness schema", "Schema", "Medium"],
    ["Images missing alt text", "Content", "Low"],
    ["No llms.txt file", "AI readiness", "Low"],
  ];
  return (
    <Panel title="Site audit" meta="acmeplumbing.com · 142 pages">
      <div className="grid grid-cols-4 border-b border-line text-center">
        {[["Technical", 88], ["Content", 79], ["Schema", 71], ["AI", 64]].map(([l, v]) => (
          <div key={l} className="border-r border-line px-2 py-4 last:border-r-0">
            <p className="text-xl font-semibold tracking-tight tabular-nums">{v}</p>
            <p className="text-xs text-muted">{l}</p>
          </div>
        ))}
      </div>
      <ul className="divide-y divide-line text-sm">
        {issues.map(([t, c, sev]) => (
          <li key={t} className="flex items-center gap-3 px-5 py-3">
            <span className={`size-2 shrink-0 rounded-full ${sev === "High" ? "bg-bad" : sev === "Medium" ? "bg-warn" : "bg-[#c7c7cc]"}`} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{t}</span>
            <span className="hidden shrink-0 text-xs text-muted sm:block">{c}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function CrawlerTable() {
  const bots: [string, string][] = [
    ["Googlebot", "Google Search and AI Overviews"],
    ["Bingbot", "Bing, Copilot and ChatGPT search"],
    ["OAI-SearchBot", "Citations in ChatGPT search"],
    ["ChatGPT-User", "ChatGPT reading a page on request"],
    ["GPTBot", "OpenAI model training"],
    ["PerplexityBot", "Citations in Perplexity"],
    ["Claude-SearchBot", "Citations in Claude search"],
    ["ClaudeBot", "Anthropic model data"],
    ["Google-Extended", "Gemini and Vertex AI"],
    ["Applebot-Extended", "Apple Intelligence"],
  ];
  return (
    <div className="rounded-3xl border border-line p-6 sm:p-8">
      <h3 className="text-xl font-semibold tracking-tight">Ten crawlers, checked by name</h3>
      <p className="mt-2 max-w-2xl text-ink-soft">
        A single line in robots.txt can hide you from an AI engine. The audit reads your rules the way each crawler does and
        separates search bots, which decide whether you get cited, from training bots, which you may choose to block.
      </p>
      <dl className="mt-6 grid gap-x-8 sm:grid-cols-2">
        {bots.map(([bot, use]) => (
          <div key={bot} className="flex items-baseline justify-between gap-4 border-t border-line py-3 text-sm">
            <dt className="font-mono text-[0.8rem] text-ink">{bot}</dt>
            <dd className="text-right text-ink-soft">{use}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function SchemaVisual() {
  return (
    <div className="rounded-3xl bg-mist p-3 sm:p-4">
      <div className="overflow-hidden rounded-2xl bg-ink">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <p className="text-sm font-medium text-white">LocalBusiness</p>
          <p className="text-xs text-[#7ad3a1]">Valid</p>
        </div>
        <pre className="overflow-x-auto px-5 py-5 font-mono text-[0.78rem] leading-relaxed text-white/80">
{`{
  "@context": "https://schema.org",
  "@type": "Plumber",
  "name": "Acme Plumbing",
  "url": "https://acmeplumbing.com",
  "telephone": "+1 512 555 0142",
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Austin",
    "addressRegion": "TX"
  },
  "areaServed": "Austin TX"
}`}
        </pre>
      </div>
    </div>
  );
}

function QueryVisual() {
  const rows = [
    ["tankless water heater cost", "None", "9.1%", "None", "None"],
    ["water heater repair", "#2", "4.3%", "#4", "None"],
    ["water heater repair near me", "#5", "None", "#7", "None"],
    ["how to flush a water heater", "#8", "None", "None", "None"],
  ];
  return (
    <Panel title="Query intel" meta="4 channels · 1,284 queries">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[30rem] text-left text-sm">
          <thead>
            <tr className="text-xs text-muted">
              <th className="px-5 py-2.5 font-medium">Query</th>
              <th className="px-3 py-2.5 font-medium">Organic</th>
              <th className="px-3 py-2.5 font-medium">Ads conv.</th>
              <th className="px-3 py-2.5 font-medium">Map</th>
              <th className="px-3 py-2.5 font-medium">Video</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line border-t border-line">
            {rows.map((r) => (
              <tr key={r[0]}>
                <td className="px-5 py-3 font-medium">{r[0]}</td>
                {r.slice(1).map((c, i) => (
                  <td key={i} className={`px-3 py-3 tabular-nums ${c === "None" ? "text-[#c7c7cc]" : "text-ink-soft"}`}>{c === "None" ? "·" : c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Opportunities() {
  const items: [string, string, string][] = [
    ["Paid winner, no organic page", "Build content", "A query converts in Ads but you have no first page organic result. Write the page."],
    ["Paying for clicks you already win", "Save budget", "You rank at the top organically and still bid on it. Test pausing the ad."],
    ["Striking distance", "Optimize", "You sit between positions 4 and 20. A tighter title and a few internal links can move it."],
    ["Pages competing for one query", "Consolidate", "Several pages split the clicks. Merge them or make one clearly the main page."],
    ["Local intent, weak map pack", "Local", "People want someone nearby and you are not in the top three on the map."],
    ["Question with no video", "Video", "People ask it on YouTube and you have no answer there. Record a short one."],
  ];
  return (
    <div>
      <h3 className="text-xl font-semibold tracking-tight">Six opportunities, flagged for you</h3>
      <div className="mt-6 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {items.map(([t, tag, b]) => (
          <div key={t} className="bg-white p-6">
            <p className="text-xs font-medium text-muted">{tag}</p>
            <p className="mt-1.5 font-semibold">{t}</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{b}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function RevenueVisual() {
  const rows: [string, number][] = [
    ["Google organic", 41200],
    ["Google Ads", 22800],
    ["ChatGPT", 6400],
    ["Google Maps", 5100],
    ["Perplexity", 1900],
  ];
  const max = rows[0][1];
  return (
    <Panel title="Revenue by channel" meta="Last 90 days · 212 leads">
      <ul className="space-y-4 px-5 py-5 text-sm">
        {rows.map(([name, v]) => (
          <li key={name}>
            <div className="flex items-baseline justify-between">
              <span>{name}</span>
              <span className="text-ink-soft tabular-nums">${v.toLocaleString("en-US")}</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-[#ececf0]">
              <div className="h-1.5 rounded-full bg-ink" style={{ width: `${(v / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <div className="border-t border-line px-5 py-3.5 text-xs text-muted">
        Example data. <Link href="/how-it-works#prove" className="text-ink underline underline-offset-2">How tracking works</Link>
      </div>
    </Panel>
  );
}
