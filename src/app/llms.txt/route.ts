import { appUrl } from "@/lib/google/oauth";
import { GUIDES } from "@/lib/guides";

// Read the base URL at request time, like the sitemap.
export const dynamic = "force-dynamic";

/** llms.txt: a plain text guide to the site for AI tools (https://llmstxt.org). */
export function GET() {
  const base = appUrl();
  const body = `# Search First Digital

> Search First Digital is an SEO and AI search workspace. It maps real search demand into page plans, audits sites for Google and AI answer engines, compares organic, paid, local and video search terms in one table, and ties queries and AI referrals to leads and revenue.

## Product

- [Features](${base}/features): Intent map, site audit, schema builder, query intel and revenue attribution, with what each one checks and produces.
- [How it works](${base}/how-it-works): The three steps (connect, diagnose, prove it) and answers to common questions.
- [Pricing](${base}/pricing): Free plan, pay as you go audit credits from $9 that never expire, and a one time $49 founder deal for the first 100 users. No monthly fees. Free and unlimited during the beta.
- [Home](${base}/): Overview of the product.

## Key facts

- Intent map: expands a service with Google Autocomplete and Search Console queries, classifies intent (transactional, commercial, informational, local, navigational) and groups queries into pages with URLs, titles and navigation.
- Site audit: crawls up to 300 pages while following robots.txt, and checks technical SEO, content, structured data, PageSpeed and AI readiness, including access for ten search and AI crawlers and the presence of llms.txt.
- Schema builder: generates and validates JSON-LD for Organization, LocalBusiness, Service, Product, FAQPage, Article and WebSite.
- Query intel: merges Search Console, Google Ads, map pack and YouTube search terms, and flags six opportunity types such as paid winners with no organic page.
- Revenue attribution: splits GA4 organic conversions across the queries behind each landing page, and a tracking snippet labels leads from ChatGPT, Perplexity, Gemini, Copilot and Claude as their own channels.

## Guides

${GUIDES.map((g) => `- [${g.title}](${base}/guides/${g.slug}): ${g.description}`).join("\n")}

## Accounts

- [Create a free account](${base}/signup)
- [Log in](${base}/login)

## Legal

- [Privacy policy](${base}/privacy)
- [Terms of service](${base}/terms)
- [Refund policy](${base}/refunds)
`;
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
