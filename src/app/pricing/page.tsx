import type { Metadata } from "next";
import Link from "next/link";
import { SiteCta, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Pricing",
  description:
    "Free to start, with no monthly bill. Pay only for audits with credits that never expire, or grab a one time founder deal. Everything is free during the beta.",
  path: "/pricing",
});

const FREE = [
  "1 site",
  "1 site audit a month, up to 50 pages",
  "3 intent maps a month",
  "Query intel and the revenue tab",
  "Lead tracking snippet",
  "Schema builder",
  "Fix tracker",
  "AI mention checks on your own API keys",
];

const PACKS: { name: string; price: number; credits: number; note: string }[] = [
  { name: "Starter", price: 9, credits: 3, note: "A quarterly checkup for one site." },
  { name: "Standard", price: 25, credits: 10, note: "Regular audits across a few sites." },
  { name: "Big", price: 59, credits: 30, note: "Freelancers and small agencies." },
];

const LIFETIME = [
  "Unlimited sites",
  "Unlimited audits, up to 300 pages each",
  "Unlimited intent maps",
  "Everything in Free",
  "White label PDF reports",
  "Every future feature",
];

const FAQ: [string, string][] = [
  [
    "Is there a monthly fee?",
    "No. The free plan is free forever, credits are a one time purchase, and the founder deal is paid once. Nothing renews.",
  ],
  [
    "What does a credit get me?",
    "One credit runs one full site audit of up to 300 pages, or adds five intent maps. Credits never expire and work across all of your sites.",
  ],
  [
    "Why do audits cost credits when other tools are free?",
    "An audit crawls your whole site and runs Google PageSpeed checks, which is the one part that costs us real money to run. Everything else stays free.",
  ],
  [
    "What happens during the beta?",
    "Everything is free and unlimited while we're in beta. Credits and the founder deal open when the beta ends, and beta users hear about the founder deal first.",
  ],
  [
    "How many founder deals are there?",
    "100. Once they're gone, the founder deal closes for good and credits are the only paid option.",
  ],
  [
    "Can I get a refund?",
    "Yes. A credit pack is fully refundable within 14 days if none of its credits were used, and the founder deal is refundable within 14 days for any reason. Billing mistakes are always refunded. See the refund policy for details.",
  ],
];

export default function PricingPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader active="/pricing" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <main className="flex-1">
        <section className="px-5 pt-20 pb-12 text-center sm:pt-28">
          <p className="eyebrow">Pricing</p>
          <h1 className="mx-auto mt-4 max-w-4xl text-[2.75rem] leading-[1.04] font-semibold tracking-[-0.04em] text-balance sm:text-7xl">
            No monthly bill. Ever.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-ink-soft sm:text-xl">
            Start free. Pay only when you run audits, with credits that never expire. Or pay once and never think about it again.
          </p>
          <div className="mx-auto mt-8 inline-flex items-center gap-2.5 rounded-full bg-orange-wash px-4 py-2 text-sm text-orange-deep">
            <span className="size-2 rounded-full bg-orange" aria-hidden="true" />
            Everything is free and unlimited during the beta.
          </div>
        </section>

        <section className="px-5 pb-24 sm:pb-28">
          <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-3">
            {/* Free */}
            <div className="flex flex-col rounded-3xl border border-line p-8">
              <h2 className="text-xl font-semibold tracking-tight">Free</h2>
              <p className="mt-1 text-ink-soft">For one site, forever.</p>
              <p className="mt-6 flex items-baseline gap-1.5">
                <span className="text-5xl font-semibold tracking-[-0.03em]">$0</span>
              </p>
              <p className="mt-1 text-sm text-muted">No card needed</p>
              <List items={FREE} />
              <Link href="/signup" className="btn-ghost mt-auto w-full py-3">Start free</Link>
            </div>

            {/* Credits */}
            <div className="flex flex-col rounded-3xl border border-line p-8">
              <h2 className="text-xl font-semibold tracking-tight">Credits</h2>
              <p className="mt-1 text-ink-soft">Pay only for what you run.</p>
              <p className="mt-6 flex items-baseline gap-1.5">
                <span className="text-sm text-muted">from</span>
                <span className="text-5xl font-semibold tracking-[-0.03em]">$9</span>
              </p>
              <p className="mt-1 text-sm text-muted">One time. Credits never expire.</p>
              <ul className="mt-8 mb-8 divide-y divide-line rounded-2xl border border-line">
                {PACKS.map((p) => (
                  <li key={p.name} className="flex items-center justify-between gap-4 px-4 py-3.5">
                    <div>
                      <p className="font-medium">
                        {p.name} <span className="font-normal text-muted">· {p.credits} credits</span>
                      </p>
                      <p className="text-sm text-ink-soft">{p.note}</p>
                    </div>
                    <p className="shrink-0 text-lg font-semibold tabular-nums">${p.price}</p>
                  </li>
                ))}
              </ul>
              <p className="mb-8 text-sm text-ink-soft">1 credit runs a full audit of up to 300 pages, or adds 5 intent maps. Includes everything in Free, on unlimited sites.</p>
              <span className="btn-ghost mt-auto w-full cursor-default py-3 text-muted hover:border-line">Opens after the beta</span>
            </div>

            {/* Founder */}
            <div className="relative flex flex-col rounded-3xl bg-ink p-8 text-white">
              <span className="absolute top-8 right-8 rounded-full bg-orange px-3 py-1 text-xs font-medium">First 100 only</span>
              <h2 className="text-xl font-semibold tracking-tight">Founder</h2>
              <p className="mt-1 text-white/70">Pay once. Use it for life.</p>
              <p className="mt-6 flex items-baseline gap-1.5">
                <span className="text-5xl font-semibold tracking-[-0.03em]">$49</span>
              </p>
              <p className="mt-1 text-sm text-white/60">One time payment</p>
              <List items={LIFETIME} dark />
              <Link href="/signup" className="btn-primary mt-auto w-full py-3">Join the beta for first access</Link>
            </div>
          </div>
          <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-muted">
            Prices in US dollars. Full refunds within 14 days on unused credit packs and the founder deal. <Link href="/refunds" className="underline underline-offset-2 hover:text-ink">Refund policy</Link>
          </p>
        </section>

        <section className="bg-mist px-5 py-24 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <h2 className="max-w-2xl text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">What it costs in real life.</h2>
            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {[
                ["A local plumber", "Audits their site once a quarter and checks the revenue tab every month.", "$9 a year", "One Starter pack covers the year."],
                ["A freelancer with five clients", "Runs a monthly audit for each client before their check in call.", "About $118 a year", "Two Big packs, used across every client."],
                ["An early believer", "Wants every feature, unlimited, without counting anything.", "$49 once", "The founder deal, while spots last."],
              ].map(([who, what, cost, how]) => (
                <div key={who} className="flex flex-col rounded-3xl bg-white p-7">
                  <h3 className="text-lg font-semibold tracking-tight">{who}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{what}</p>
                  <p className="mt-6 text-3xl font-semibold tracking-tight">{cost}</p>
                  <p className="mt-1 text-sm text-muted">{how}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-24 sm:py-32">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.6fr]">
            <h2 className="text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">Pricing questions.</h2>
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

        <SiteCta title="Free while we're in beta." body="Create an account today and use everything, unlimited, at no cost." />
      </main>

      <SiteFooter />
    </div>
  );
}

function List({ items, dark = false }: { items: string[]; dark?: boolean }) {
  return (
    <ul className="mt-8 mb-8 space-y-3">
      {items.map((t) => (
        <li key={t} className="flex gap-3">
          <svg viewBox="0 0 20 20" className={`mt-1 size-4 shrink-0 ${dark ? "text-orange" : "text-orange-deep"}`} fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className={dark ? "text-white/90" : undefined}>{t}</span>
        </li>
      ))}
    </ul>
  );
}
