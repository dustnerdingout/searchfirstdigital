import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { LegalPage, supportEmail } from "@/components/LegalPage";

export const metadata: Metadata = pageMeta({
  title: "Privacy policy",
  description: "How Search First Digital collects, uses and protects your account data, Google data and the leads recorded by the tracking snippet.",
  path: "/privacy",
});

export default function PrivacyPage() {
  const email = supportEmail();
  return (
    <LegalPage title="Privacy policy" updated="December 2026">
      <p>
        Search First Digital (&quot;we&quot;) provides an SEO workspace for website owners and the people who manage their sites.
        This policy explains what we collect, why, and the choices you have.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account data:</strong> your name, email address and a one way hash of your password.</li>
        <li><strong>Site data you add:</strong> domains, crawl results, intent maps, schema you save, and CSV exports you upload (search queries, ad search terms, landing page metrics, map pack ranks, YouTube search terms).</li>
        <li><strong>Google data you connect:</strong> if you connect Google, we store an encrypted refresh token and read Search Console query and page performance and GA4 landing page sessions, key events and revenue for the property you choose.</li>
        <li><strong>Lead events from your site:</strong> if you install the tracking snippet, it sends the first landing page, referrer, UTM tags, a form label and an optional value when a form is submitted. It does not send form contents, names, emails or phone numbers, and it does not set cookies.</li>
        <li><strong>Technical logs:</strong> standard server logs such as IP address and request time, kept for security and debugging.</li>
      </ul>

      <h2>How we use it</h2>
      <p>Only to provide the service to you: run audits, build reports, show attribution, keep your account secure, and contact you about your account. We do not sell personal data and we do not use your data for advertising.</p>

      <h2>Google user data</h2>
      <p>
        We request read only access to Google Search Console and Google Analytics. Data from these APIs is shown only to you inside
        your workspace and is used only to provide the reports you ask for. We do not transfer it to others except as needed to run the
        service, comply with law, or as part of a merger or acquisition with notice to you. We do not use it for advertising, and no
        person at Search First Digital reads it unless you ask us to for support, it is needed for security, or the law requires it.
      </p>
      <p>
        Search First Digital&apos;s use and transfer of information received from Google APIs adheres to the{" "}
        <a className="font-semibold text-orange-deep underline" href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>,
        including the Limited Use requirements.
      </p>
      <p>You can disconnect Google at any time in a site&apos;s settings, which deletes the stored token. You can also revoke access from your Google account permissions page.</p>

      <h2>Where data is stored</h2>
      <p>Data is stored with our hosting and database providers in the United States. Google refresh tokens are encrypted at rest. Passwords are hashed and never stored in plain text.</p>

      <h2>Retention and deletion</h2>
      <p>We keep your data while your account is active. Deleting a site removes its audits, maps, imports and leads immediately. To delete your whole account, contact us and we will remove it within 30 days.</p>

      <h2>Contact</h2>
      <p>{email ? <>Questions or requests: <a className="font-semibold text-orange-deep underline" href={`mailto:${email}`}>{email}</a>.</> : "Questions or requests: use the contact details on our website."}</p>
    </LegalPage>
  );
}
