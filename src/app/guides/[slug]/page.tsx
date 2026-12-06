import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PROSE } from "@/components/LegalPage";
import { SiteCta, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { GUIDES, getGuide, monthYear } from "@/lib/guides";
import { appUrl } from "@/lib/google/oauth";
import { SITE_NAME, pageMeta } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  const meta = pageMeta({ title: guide.title, description: guide.description, path: `/guides/${guide.slug}` });
  return { ...meta, openGraph: { ...meta.openGraph, type: "article", publishedTime: guide.published } };
}

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const { Body } = guide;
  const base = appUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    datePublished: guide.published,
    dateModified: guide.published,
    mainEntityOfPage: `${base}/guides/${guide.slug}`,
    image: `${base}/og`,
    author: { "@type": "Organization", name: SITE_NAME, url: base },
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: `${base}/brand/logo.png` } },
  };
  const others = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 2);

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader active="/guides" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="flex-1">
        <article className="mx-auto w-full max-w-3xl px-5 pt-16 pb-20">
          <Link href="/guides" className="text-sm text-ink-soft hover:text-ink">← All guides</Link>
          <h1 className="mt-6 text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-5xl">{guide.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-soft">{guide.description}</p>
          <p className="mt-5 text-sm text-muted">{monthYear(guide.published)} · {guide.minutes} min read</p>
          <div className={`mt-12 border-t border-line pt-10 text-[1.0625rem] ${PROSE}`}>
            <Body />
          </div>
        </article>
        {others.length > 0 && (
          <section className="px-5 pb-20">
            <div className="mx-auto max-w-3xl border-t border-line pt-10">
              <p className="text-sm font-semibold">Next guide</p>
              {others.map((g) => (
                <Link key={g.slug} href={`/guides/${g.slug}`} className="group mt-4 block">
                  <p className="text-xl font-semibold tracking-tight group-hover:text-orange-deep">{g.title}</p>
                  <p className="mt-1 text-ink-soft">{g.description}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
        <SiteCta title="Check your own site." body="Create a free account and run an audit. It checks everything in this guide automatically." />
      </main>
      <SiteFooter />
    </div>
  );
}
