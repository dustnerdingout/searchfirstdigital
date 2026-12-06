import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL, pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Terms of service",
  description:
    "The terms for using Search First Digital: accounts, the beta, credits and the founder deal, refunds, the crawler, the tracking snippet and your data.",
  path: "/terms",
});

const mail = <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>;

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated={LEGAL.updated}>
      <p>
        Search First Digital is a DBA of {LEGAL.entity} (&quot;we&quot;, &quot;us&quot;). These terms apply when you create an
        account or use the service. By creating an account, you agree to them.
      </p>

      <h2>1. Your account</h2>
      <ul>
        <li>You must be at least 18 and able to enter a contract.</li>
        <li>Keep your login secure. You are responsible for activity under your account.</li>
        <li>Give us a real email address. We use it for password resets and important account notices.</li>
      </ul>

      <h2>2. The beta</h2>
      <p>
        The service is in beta. During the beta, every feature is free and unlimited. Features may change, and things may
        occasionally break while we improve them. Before paid plans start, we will tell you by email at least 14 days ahead. Your
        sites and data carry over when the beta ends.
      </p>

      <h2>3. Plans and payments</h2>
      <ul>
        <li>
          <strong>Free plan:</strong> free for as long as we offer the service, with the limits shown on the{" "}
          <Link href="/pricing">pricing page</Link>.
        </li>
        <li>
          <strong>Credits:</strong> bought once, not as a subscription. Credits never expire while the service runs, have no cash
          value, and can&apos;t be transferred to another account.
        </li>
        <li>
          <strong>Founder deal:</strong> a one time payment for unlimited use for as long as we run the service. It is limited to
          the first 100 buyers, is for your own sites and clients, and can&apos;t be resold or shared outside your account.
        </li>
        <li>Prices are in US dollars. Sales tax may be added where the law requires it.</li>
        <li>Payments are processed by Stripe. We never see or store your full card number.</li>
        <li>If prices change, credits and founder deals you already bought are not affected.</li>
      </ul>
      <p>Nothing renews automatically, so there is nothing to cancel.</p>

      <h2>4. Refunds</h2>
      <p>
        You can get a full refund within {LEGAL.refundDays} days of purchase for a credit pack with no credits used, or for the
        founder deal for any reason. Billing mistakes are always refunded. Details are in our{" "}
        <Link href="/refunds">refund policy</Link>.
      </p>

      <h2>5. Sites you add</h2>
      <p>
        Only add and audit sites you own or are authorized to manage. Our crawler identifies itself as SearchFirstBot, follows
        robots.txt and limits how fast it requests pages. Don&apos;t use the service to overload, probe or attack any site or
        network.
      </p>

      <h2>6. The tracking snippet</h2>
      <p>
        If you install the lead tracking snippet on a site, you are responsible for using it lawfully there. That includes
        describing it in that site&apos;s privacy policy and getting visitor consent where the law requires it. The snippet does
        not send form contents, and you must not configure it to collect sensitive information. For lead data, we act on your
        behalf and only process it to provide your reports.
      </p>

      <h2>7. Your data</h2>
      <p>
        You own the data you upload and the reports you create. You let us process it only to run the service for you, as
        described in the <Link href="/privacy">privacy policy</Link>. You can delete a site at any time, or ask us for a copy of your data.
      </p>

      <h2>8. Acceptable use</h2>
      <ul>
        <li>No attempts to access other users&apos; data or to get around security, credit or usage limits.</li>
        <li>No automated scraping of the app, and no reselling of access without our written permission.</li>
        <li>No fake lead events, and no uploading data you aren&apos;t allowed to share.</li>
      </ul>

      <h2>9. Recommendations, not guarantees</h2>
      <p>
        Audits, intent maps, opportunities and revenue attribution are estimates based on the data available. Rankings, AI
        answers, traffic and revenue depend on many things outside our control. We don&apos;t guarantee any result.
      </p>

      <h2>10. Other services</h2>
      <p>
        Some features use Google Search Console, Google Analytics, PageSpeed Insights and other outside services. Your use of
        those is also subject to their own terms. If an outside service changes or stops working, the related feature may change
        too.
      </p>

      <p>
        AI mention checks run on API keys you add from OpenAI, Google or Perplexity. Those providers bill you directly under
        their own terms, and we aren&apos;t responsible for their charges, limits or answers. We only use your keys for checks you
        start. You can remove a key at any time.
      </p>

      <h2>11. Availability and changes</h2>
      <p>
        We work to keep the service running but can&apos;t promise it will never be interrupted. We may update features or these
        terms. If a change is significant, we will tell you by email or in the app before it takes effect.
      </p>
      <p>
        If we ever shut the service down, we will give at least 30 days&apos; notice, let you export your data, and refund any
        unused credits.
      </p>

      <h2>12. Ending your account</h2>
      <p>
        You can stop using the service at any time and ask us to delete your account. We may suspend or close accounts that break
        these terms. If we close an account without cause, we will refund any unused credits.
      </p>

      <h2>13. Liability</h2>
      <p>
        The service is provided &quot;as is.&quot; To the extent the law allows, we are not liable for indirect or consequential
        losses, such as lost profits or lost rankings. Our total liability is limited to the amount you paid us in the 12 months
        before the claim. You agree to cover our reasonable costs if a claim arises from content you upload or sites you audit
        without permission.
      </p>

      <h2>14. Governing law</h2>
      <p>
        These terms are governed by the laws of the State of {LEGAL.state}, without regard to its conflict of law rules. Before
        filing any claim, please email us so we can try to resolve it informally.
      </p>

      <h2>15. Contact</h2>
      <p>Questions about these terms: {mail}.</p>
    </LegalPage>
  );
}
