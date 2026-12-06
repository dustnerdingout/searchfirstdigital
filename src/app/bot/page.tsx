import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL, pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "SearchFirstBot",
  description: "What SearchFirstBot is, why it visited your site, how it behaves, and how to block it with robots.txt.",
  path: "/bot",
});

export default function BotPage() {
  return (
    <LegalPage title="SearchFirstBot" updated={LEGAL.updated}>
      <p>
        SearchFirstBot is the crawler behind Search First Digital&apos;s site audit. If you saw it in your server logs, someone
        ran an audit on your site, usually the site&apos;s owner or the agency that manages it.
      </p>

      <h2>How it identifies itself</h2>
      <pre className="overflow-x-auto rounded-xl bg-mist p-4 font-mono text-sm text-ink">
        Mozilla/5.0 (compatible; SearchFirstBot/1.0; +https://searchfirstdigital.com/bot)
      </pre>

      <h2>How it behaves</h2>
      <ul>
        <li>It reads your robots.txt first and skips anything you disallow.</li>
        <li>It only runs when a person starts an audit. It does not crawl the web on its own.</li>
        <li>It fetches a limited number of pages per audit (up to 300) with only a few requests at a time.</li>
        <li>It only requests public pages, the same ones any visitor can see.</li>
        <li>It does not submit forms, log in, or collect personal information from your pages.</li>
      </ul>

      <h2>How to block it</h2>
      <p>Add these lines to your robots.txt file:</p>
      <pre className="overflow-x-auto rounded-xl bg-mist p-4 font-mono text-sm text-ink">{`User-agent: SearchFirstBot
Disallow: /`}</pre>

      <h2>Questions or problems</h2>
      <p>
        If the crawler caused trouble for your site, email <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> with
        your domain and the approximate time, and we&apos;ll look into it.
      </p>
    </LegalPage>
  );
}
