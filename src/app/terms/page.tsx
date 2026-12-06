import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { LegalPage, supportEmail } from "@/components/LegalPage";

export const metadata: Metadata = pageMeta({
  title: "Terms of service",
  description: "The terms that apply when you create a Search First Digital account and use the workspace, crawler and tracking snippet.",
  path: "/terms",
});

export default function TermsPage() {
  const email = supportEmail();
  return (
    <LegalPage title="Terms of service" updated="December 2026">
      <p>By creating an account you agree to these terms.</p>

      <h2>Your account</h2>
      <p>Keep your login secure. You are responsible for activity under your account. You must be at least 18 and able to enter a contract.</p>

      <h2>Sites you add</h2>
      <p>Only add and crawl sites you own or are authorized to manage. Our crawler identifies itself as SearchFirstBot, follows robots.txt, and limits its request rate. Do not use the service to overload, probe or attack any site or network.</p>

      <h2>Your data</h2>
      <p>You own the data you upload and the reports you create. You give us permission to process it only to run the service for you, as described in the privacy policy.</p>

      <h2>Acceptable use</h2>
      <ul>
        <li>No attempts to access other users&apos; data or to get around security or usage limits.</li>
        <li>No automated scraping of the app, and no reselling of access without written permission.</li>
        <li>No submitting fake lead events or data you are not allowed to share.</li>
      </ul>

      <h2>Recommendations, not guarantees</h2>
      <p>Audits, intent maps, opportunities and attribution are estimates based on the data available. Search rankings, AI answers and revenue depend on many factors outside our control, and we do not guarantee any result.</p>

      <h2>Availability and changes</h2>
      <p>We work to keep the service running but do not promise it will be uninterrupted. We may change features or these terms; if a change is material we will tell you by email or in the app before it takes effect.</p>

      <h2>Ending service</h2>
      <p>You can stop using the service and delete your data at any time. We may suspend accounts that break these terms.</p>

      <h2>Liability</h2>
      <p>The service is provided &quot;as is.&quot; To the extent the law allows, we are not liable for indirect or consequential losses, and our total liability is limited to the amount you paid us in the 12 months before the claim.</p>

      <h2>Contact</h2>
      <p>{email ? <>Questions: <a className="font-semibold text-orange-deep underline" href={`mailto:${email}`}>{email}</a>.</> : "Questions: use the contact details on our website."}</p>
    </LegalPage>
  );
}
