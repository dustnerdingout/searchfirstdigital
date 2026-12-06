import type { Metadata } from "next";
import Link from "next/link";
import { SiteCta, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { GUIDES, monthYear } from "@/lib/guides";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Guides",
  description: "Plain English, step by step guides to getting found in Google and AI answers, written for site owners.",
  path: "/guides",
});

export default function GuidesIndex() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader active="/guides" />
      <main className="flex-1">
        <section className="px-5 pt-20 pb-12 sm:pt-28">
          <div className="mx-auto max-w-4xl">
            <p className="eyebrow">Guides</p>
            <h1 className="mt-4 text-[2.75rem] leading-[1.04] font-semibold tracking-[-0.04em] text-balance sm:text-6xl">
              Get found. Step by step.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft sm:text-xl">
              Short guides you can follow in one sitting, with no jargon and a task to do at the end of each.
            </p>
          </div>
        </section>
        <section className="px-5 pb-24">
          <ul className="mx-auto max-w-4xl divide-y divide-line border-y border-line">
            {GUIDES.map((g) => (
              <li key={g.slug}>
                <Link href={`/guides/${g.slug}`} className="group block py-8">
                  <p className="text-sm text-muted">{monthYear(g.published)} · {g.minutes} min read</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-balance group-hover:text-orange-deep">{g.title}</h2>
                  <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">{g.description}</p>
                  <p className="mt-4 text-sm font-medium text-orange-deep">Read the guide →</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <SiteCta />
      </main>
      <SiteFooter />
    </div>
  );
}
