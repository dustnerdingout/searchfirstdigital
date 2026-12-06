import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL, pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Privacy policy",
  description:
    "What Search First Digital collects, why, who helps us run the service, how Google data is handled, and how to access or delete your data.",
  path: "/privacy",
});

const mail = <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>;

const PROVIDERS: [string, string, string][] = [
  ["Vercel", "Hosts the website and app", "Request logs, everything shown in the app"],
  ["Supabase", "Database", "Your account, sites, reports and leads"],
  ["Resend", "Sends account email", "Your email address and the message, such as a password reset link"],
  ["Stripe", "Processes payments (once paid plans open)", "Your name, email and payment details"],
  ["Google", "Search Console, Analytics and PageSpeed Insights", "Only what you connect, plus public page addresses we test for speed"],
  ["OpenAI, Google Gemini and Perplexity", "Answer AI mention checks, only if you add your own API key", "The questions and business names you enter, sent under your own account with that provider"],
];

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated={LEGAL.updated}>
      <p>
        Search First Digital is a DBA of {LEGAL.entity} (&quot;we&quot;, &quot;us&quot;). It is an SEO workspace for website
        owners and the people who manage their sites. This policy explains what we collect, why, and the choices you have.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account data:</strong> your name, email address, and a one way hash of your password. We never store your
          password itself.
        </li>
        <li>
          <strong>Site data you add:</strong> domains, crawl results, intent maps, saved schema, and CSV exports you upload (search
          queries, ad search terms, landing page metrics, map pack ranks and YouTube search terms).
        </li>
        <li>
          <strong>Google data you connect:</strong> if you connect Google, we store an encrypted access token and read Search
          Console query and page data and GA4 landing page sessions, conversions and revenue for the property you choose.
        </li>
        <li>
          <strong>AI API keys you add:</strong> if you add your own OpenAI, Google Gemini or Perplexity API key, we store it
          encrypted and use it only to run AI mention checks you start. We never show it again after you save it.
        </li>
        <li>
          <strong>Report branding:</strong> the company name, contact details and logo you add for PDF reports.
        </li>
        <li>
          <strong>Lead events from your site:</strong> see the tracking snippet section below.
        </li>
        <li>
          <strong>Payment records:</strong> once paid plans open, we keep a record of what you bought and when. Stripe handles
          your card details. We never see your full card number.
        </li>
        <li>
          <strong>Technical logs:</strong> standard server logs such as IP address, browser type and request time, kept for
          security and debugging.
        </li>
      </ul>

      <h2>How we use it</h2>
      <p>
        Only to provide the service: run audits, build reports, show attribution, process payments, keep your account secure,
        and email you about your account (such as password resets or changes to these policies). We do not sell personal data,
        we do not share it for advertising, and we do not use it to train AI models.
      </p>

      <h2>Cookies</h2>
      <p>
        Our site sets one essential cookie, <code>sfd_session</code>, which keeps you logged in for up to 30 days. We don&apos;t
        use advertising or analytics cookies, and we don&apos;t run third party tracking scripts on our site.
      </p>

      <h2>The tracking snippet</h2>
      <p>
        If you install our snippet on your website, it saves one small entry (<code>sfd_touch</code>) in each visitor&apos;s
        browser storage to remember the page they first landed on, the site that referred them and any UTM tags. When a form is
        submitted, it sends that information plus a form label and an optional value to us. It does not send form contents,
        names, emails or phone numbers, and it does not set cookies.
      </p>
      <p>
        For this lead data, you control the data and we process it on your behalf, only to show it in your reports. You are
        responsible for mentioning the snippet in your own site&apos;s privacy policy and getting consent where the law requires
        it.
      </p>

      <h2>Google user data</h2>
      <p>
        We request read only access to Google Search Console and Google Analytics. Data from these APIs is shown only to you
        inside your workspace and is used only to provide the reports you ask for. We do not transfer it to others except as
        needed to run the service, to comply with law, or as part of a merger or acquisition with notice to you. We do not use it
        for advertising or to train AI models, and no person at Search First Digital reads it unless you ask us to for support, it
        is needed for security, or the law requires it.
      </p>
      <p>
        Search First Digital&apos;s use and transfer of information received from Google APIs adheres to the{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>,
        including the Limited Use requirements.
      </p>
      <p>
        You can disconnect Google at any time in a site&apos;s settings, which deletes the stored token. You can also remove our
        access from your Google account&apos;s third party connections page.
      </p>

      <h2>Who helps us run the service</h2>
      <p>We use these providers. Each only gets what it needs to do its job.</p>
      <div className="overflow-x-auto">
        <table className="data-table min-w-[32rem]">
          <thead>
            <tr>
              <th>Provider</th>
              <th>What it does</th>
              <th>What it handles</th>
            </tr>
          </thead>
          <tbody>
            {PROVIDERS.map(([name, role, data]) => (
              <tr key={name}>
                <td className="font-medium text-ink">{name}</td>
                <td>{role}</td>
                <td>{data}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Where data is stored and how it&apos;s protected</h2>
      <p>
        Data is stored with our providers in the United States. Connections are encrypted, Google tokens are encrypted at rest,
        and passwords are hashed. Password reset links work once and expire after an hour.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Account and site data: while your account is active.</li>
        <li>Deleting a site removes its audits, maps, imports and leads right away.</li>
        <li>Deleting your account removes everything within 30 days.</li>
        <li>Payment records: kept as long as tax and accounting law requires.</li>
      </ul>

      <h2>Your rights</h2>
      <p>
        You can ask us to show you, correct, export or delete your personal data. Email {mail} from your account email and we
        will respond within 30 days. Depending on where you live (for example California or the EU), you may have more rights,
        including the right to complain to your local data protection authority. We will never treat you differently for using
        these rights.
      </p>
      <p>
        If you are in the EU or UK, we process your data to provide the service you signed up for (contract), and to keep it
        secure and working (legitimate interests).
      </p>

      <h2>Children</h2>
      <p>The service is not meant for anyone under 18, and we don&apos;t knowingly collect data from children.</p>

      <h2>Changes</h2>
      <p>
        If we change this policy in a meaningful way, we will email you or show a notice in the app before the change takes
        effect. The date at the top shows the latest version.
      </p>

      <h2>Contact</h2>
      <p>
        Privacy questions or requests: {mail}. See also our <Link href="/terms">terms of service</Link> and{" "}
        <Link href="/refunds">refund policy</Link>.
      </p>
    </LegalPage>
  );
}
