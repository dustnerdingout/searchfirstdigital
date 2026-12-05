# Search First Digital

A search first SEO workspace built on four pillars.

| Pillar | Screen | What it does |
| --- | --- | --- |
| 1. Intent driven architecture | Intent map | Expands a service with live Google Autocomplete plus your Search Console queries, classifies intent, clusters queries into pages, and proposes URLs, titles, H1s, schema and navigation. |
| 2. Dual engine visibility | Site audit, Schema | Crawls the site (robots.txt aware) for technical SEO, content, structured data and AI readiness: AI crawler access, llms.txt, JSON-LD validation, PageSpeed. Schema builder generates Organization, LocalBusiness, Service, Product, FAQPage, Article and WebSite JSON-LD. |
| 3. Omnichannel query intelligence | Query intel | Merges Search Console, Google Ads search terms, map pack ranks and YouTube search terms into one matrix and flags gaps: paid winners with no organic page, paid spend on queries you already win, striking distance, cannibalization, local and video gaps. |
| 4. Revenue attribution | Revenue | Splits GA4 organic conversions per landing page across the Search Console queries that drove them. A small tracking snippet records leads with first touch referrer, so ChatGPT, Perplexity, Gemini, Copilot and Claude referrals show up as their own channel. |

## Stack

Next.js 16 (App Router, Server Actions), Tailwind v4, Postgres in production (Supabase works), SQLite locally, Vercel hosting. No ORM: a small adapter in `src/lib/db` runs the same SQL on both.

## Run it locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://127.0.0.1:3000, create an account, add a site.

## Checks

```bash
npm run typecheck
npm test
npm run build
```

## Deploy (Vercel + Supabase)

1. Create a Supabase project and copy the pooled Postgres connection string into `DATABASE_URL`. Tables are created automatically on first request.
2. Set `SESSION_SECRET`, `APP_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `PAGESPEED_API_KEY` in Vercel project settings.
3. In Google Cloud, add `{APP_URL}/api/google/callback` as an authorized redirect URI and enable the Search Console, Analytics Data and Analytics Admin APIs. Until the OAuth app is verified by Google, add testers on the consent screen.
4. Audits run in the background with `after()`, so they are bounded by the function's max duration. Keep max pages at 100 or below on the Hobby plan.

## Security notes

- Passwords: scrypt. Sessions: HMAC signed, httpOnly cookie. Google refresh tokens: AES-256-GCM encrypted at rest.
- Every page and server action re-checks the session and that the user owns the project.
- The crawler refuses private, loopback and cloud metadata addresses on every request and redirect.
- The public lead endpoint only accepts posts from the project's own domain, caps body size and throttles per IP.

## Not built yet

- Stripe billing and plan limits.
- Scheduled re-audits and email alerts.
- Team members per workspace.
