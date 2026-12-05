import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteCta, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { currentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "Connect Google or upload CSV exports, run the audit and intent map, then install a small snippet to see which queries and AI answers turn into leads.",
};

const FAQ: [string, string][] = [
  [
    "Do I have to connect my Google account?",
    "No. Connecting Google pulls Search Console and GA4 data in automatically, but you can run the site audit, build intent maps and upload CSV exports without it.",
  ],
  [
    "Does the crawler respect robots.txt?",
    "Yes. It reads your robots.txt first and skips anything you have disallowed, just like a search engine. You choose how many pages it crawls, up to 300.",
  ],
  [
    "Which AI engines can it track?",
    "Leads that arrive from ChatGPT, Perplexity, Gemini, Copilot and Claude are labeled as their own channels. The audit also checks whether ten search and AI crawlers can reach your pages.",
  ],
  [
    "Will the tracking snippet slow my site down?",
    "It is a few lines of plain JavaScript with no outside files. It saves the first visit in the browser and only sends data when a form is submitted.",
  ],
  [
    "Which CSV exports can I upload?",
    "Google Ads search terms, rank tracker exports with map pack positions, and YouTube Studio search terms. The importer detects the columns for you.",
  ],
  [
    "Can I use it for more than one site?",
    "Yes. Each site gets its own audit history, intent maps, query data and lead tracking.",
  ],
];

export default async function HowItWorksPage() {
  const user = await currentUser();
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader signedIn={Boolean(user)} active="/how-it-works" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <main className="flex-1">
        <section className="px-5 pt-20 pb-16 text-center sm:pt-28">
          <p className="eyebrow">How it works</p>
          <h1 className="mx-auto mt-4 max-w-4xl text-[2.75rem] leading-[1.04] font-semibold tracking-[-0.04em] text-balance sm:text-7xl">
            From raw data to clear decisions.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-ink-soft sm:text-xl">
            Three steps. Connect what you already have, let the tools find what is wrong and what is missing, then prove which
            fixes paid off.
          </p>
          <ol className="mx-auto mt-12 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
            {[["connect", "Connect"], ["diagnose", "Diagnose"], ["prove", "Prove it"]].map(([id, t], i) => (
              <li key={id}>
                <a href={`#${id}`} className="block rounded-2xl border border-line px-5 py-4 transition-colors hover:border-muted">
                  <span className="text-sm text-muted">Step {i + 1}</span>
                  <span className="mt-0.5 block font-semibold">{t}</span>
                </a>
              </li>
            ))}
          </ol>
        </section>

        <Step
          id="connect"
          n={1}
          title="Connect"
          lead="Add your site and bring in the data you already have. It takes a few minutes, and nothing needs to be installed yet."
          tasks={[
            ["Create a free account and add your site", "Enter your domain and a name. Each site gets its own workspace."],
            ["Sign in with Google", "Grant read access to Search Console and GA4. Queries, clicks, positions and conversions sync in."],
            ["Upload any other exports", "Drop in CSVs from Google Ads, your rank tracker and YouTube Studio. Columns are matched automatically."],
          ]}
          visual={<ConnectVisual />}
        />

        <Step
          id="diagnose"
          n={2}
          title="Diagnose"
          lead="Run the tools. Each one turns raw data into a short list of things to do, sorted by how much they matter."
          tasks={[
            ["Run the site audit", "Pick how many pages to crawl. You get scores for technical, content, schema and AI readiness, plus every issue with the pages it affects."],
            ["Build an intent map for each service", "Type a service and your city. You get a page plan with URLs, titles and navigation, grouped by what searchers want."],
            ["Open query intel", "See every query across organic, paid, map and video in one table, with opportunities flagged and a next step for each."],
            ["Fix your structured data", "Use the schema builder to generate valid JSON-LD for the gaps the audit found, then paste it into your pages."],
          ]}
          visual={<DiagnoseVisual />}
          flip
        />

        <Step
          id="prove"
          n={3}
          title="Prove it"
          lead="Add one small snippet to your site. From then on, every lead is tied to the search, page or AI answer that brought it in."
          tasks={[
            ["Paste the snippet into your site", "Copy it from the Revenue tab and paste it just before the closing body tag. It works with any form, on any platform."],
            ["Leads are recorded automatically", "Each form submission is saved with its first landing page, referrer and UTM tags. Add a value per form if you like."],
            ["See revenue by query and channel", "GA4 conversions are split across the queries behind each landing page, and AI engines appear as their own channels."],
          ]}
          visual={<SnippetVisual />}
        />

        <section className="bg-mist px-5 py-24 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <h2 className="max-w-2xl text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">What you walk away with.</h2>
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["A fix list", "Every technical, content, schema and AI issue, ranked by impact, with the pages affected."],
                ["A page plan", "The pages each service needs, with URLs, titles and where they belong in your menu."],
                ["A gap report", "Queries where paid, local or video is winning or missing, each with a next step."],
                ["A revenue view", "Which queries, pages and AI answers produce leads, and which only produce traffic."],
              ].map(([t, b]) => (
                <div key={t} className="rounded-3xl bg-white p-7">
                  <h3 className="text-lg font-semibold tracking-tight">{t}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{b}</p>
                </div>
              ))}
            </div>
            <p className="mt-10">
              <Link href="/features" className="font-medium text-ink transition-colors hover:text-orange-deep">
                See every feature in detail <span aria-hidden="true">→</span>
              </Link>
            </p>
          </div>
        </section>

        <section className="px-5 py-24 sm:py-32">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.6fr]">
            <h2 className="text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">Questions, answered.</h2>
            <div className="divide-y divide-line border-y border-line">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium [&::-webkit-details-marker]:hidden">
                    {q}
                    <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line text-muted transition-transform group-open:rotate-45" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <SiteCta signedIn={Boolean(user)} title="Start with step one." body="Create a free account, add your site and connect your data." />
      </main>

      <SiteFooter />
    </div>
  );
}

function Step({
  id,
  n,
  title,
  lead,
  tasks,
  visual,
  flip = false,
}: {
  id: string;
  n: number;
  title: string;
  lead: string;
  tasks: [string, string][];
  visual: ReactNode;
  flip?: boolean;
}) {
  return (
    <section id={id} className="scroll-mt-16 border-t border-line px-5 py-24 sm:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className={flip ? "lg:order-2" : undefined}>
          <p className="text-sm text-muted">Step {n}</p>
          <h2 className="mt-2 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">{title}</h2>
          <p className="mt-5 text-lg leading-relaxed text-pretty text-ink-soft">{lead}</p>
          <ol className="mt-8 space-y-6">
            {tasks.map(([t, b], i) => (
              <li key={t} className="flex gap-4">
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line text-sm text-ink-soft tabular-nums">{i + 1}</span>
                <div>
                  <p className="font-semibold">{t}</p>
                  <p className="mt-1 leading-relaxed text-ink-soft">{b}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className={`min-w-0 ${flip ? "lg:order-1" : ""}`}>{visual}</div>
      </div>
    </section>
  );
}

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl bg-mist p-3 sm:p-4">
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="border-b border-line px-5 py-3.5 text-sm font-medium">{title}</div>
        {children}
      </div>
    </div>
  );
}

function ConnectVisual() {
  const sources: [string, string, boolean][] = [
    ["Google Search Console", "Synced", true],
    ["Google Analytics 4", "Synced", true],
    ["Google Ads search terms", "CSV uploaded", true],
    ["Rank tracker (map pack)", "CSV uploaded", true],
    ["YouTube Studio", "Not added", false],
  ];
  return (
    <Frame title="Data sources">
      <ul className="divide-y divide-line text-sm">
        {sources.map(([name, status, ok]) => (
          <li key={name} className="flex items-center justify-between gap-4 px-5 py-4">
            <span>{name}</span>
            <span className={`flex items-center gap-2 text-xs ${ok ? "text-ink-soft" : "text-muted"}`}>
              <span className={`size-2 rounded-full ${ok ? "bg-good" : "bg-[#c7c7cc]"}`} aria-hidden="true" />
              {status}
            </span>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

function DiagnoseVisual() {
  const todo: [string, string][] = [
    ["Allow OAI-SearchBot in robots.txt", "Audit"],
    ["Write a page for “tankless water heater cost”", "Query intel"],
    ["Create /austin/water-heater-repair", "Intent map"],
    ["Add LocalBusiness schema to the contact page", "Schema"],
    ["Stop bidding on “acme plumbing”", "Query intel"],
  ];
  return (
    <Frame title="This week's priorities">
      <ul className="divide-y divide-line text-sm">
        {todo.map(([t, src], i) => (
          <li key={t} className="flex items-center gap-4 px-5 py-4">
            <span className="w-4 shrink-0 text-muted tabular-nums">{i + 1}</span>
            <span className="min-w-0 flex-1">{t}</span>
            <span className="hidden shrink-0 text-xs text-muted sm:block">{src}</span>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

function SnippetVisual() {
  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-mist p-3 sm:p-4">
        <div className="overflow-hidden rounded-2xl bg-ink">
          <div className="border-b border-white/10 px-5 py-3.5 text-sm font-medium text-white">Paste before &lt;/body&gt;</div>
          <pre className="overflow-x-auto px-5 py-5 font-mono text-[0.78rem] leading-relaxed text-white/80">
{`<script>
  (function () {
    // saves the first visit, then
    // reports each form submission
    ...
  })();
</script>`}
          </pre>
        </div>
      </div>
      <Frame title="Latest leads">
        <ul className="divide-y divide-line text-sm">
          {[
            ["Emergency repair request", "ChatGPT", "$450"],
            ["Tankless install quote", "Google organic", "$3,200"],
            ["Service call", "Google Maps", "$180"],
          ].map(([l, src, v]) => (
            <li key={l} className="flex items-center gap-4 px-5 py-3.5">
              <span className="min-w-0 flex-1 truncate">{l}</span>
              <span className="shrink-0 text-xs text-muted">{src}</span>
              <span className="w-14 shrink-0 text-right tabular-nums">{v}</span>
            </li>
          ))}
        </ul>
      </Frame>
    </div>
  );
}
