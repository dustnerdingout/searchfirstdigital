import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL, pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Refund policy",
  description: `Full refunds within ${LEGAL.refundDays} days for unused credit packs and the founder deal, and always for billing mistakes. Here's how to ask.`,
  path: "/refunds",
});

const mail = <a href={`mailto:${LEGAL.contactEmail}?subject=Refund%20request`}>{LEGAL.contactEmail}</a>;

export default function RefundsPage() {
  return (
    <LegalPage title="Refund policy" updated={LEGAL.updated}>
      <p>
        We want you to feel safe trying Search First Digital. There are no subscriptions, so nothing renews and there&apos;s
        nothing to cancel. If a purchase doesn&apos;t work out, here&apos;s what we refund.
      </p>

      <h2>What you can get back</h2>
      <div className="overflow-x-auto">
        <table className="data-table min-w-[30rem]">
          <thead>
            <tr>
              <th>Purchase</th>
              <th>Refund</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="font-medium text-ink">Credit pack</td>
              <td>Full refund within {LEGAL.refundDays} days of purchase, as long as none of its credits were used.</td>
            </tr>
            <tr>
              <td className="font-medium text-ink">Founder deal</td>
              <td>Full refund within {LEGAL.refundDays} days of purchase, for any reason.</td>
            </tr>
            <tr>
              <td className="font-medium text-ink">Billing mistakes</td>
              <td>Duplicate charges or charges you didn&apos;t make are always refunded in full, with no time limit.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        <strong>For example:</strong> you buy a Standard pack on the 1st and change your mind on the 10th without running an
        audit. You get the full $25 back. If you had already run one audit with it, that pack is no longer refundable.
      </p>

      <h2>What isn&apos;t refundable</h2>
      <ul>
        <li>Credit packs with any credits used.</li>
        <li>Purchases more than {LEGAL.refundDays} days old, except billing mistakes.</li>
      </ul>
      <p>
        Two exceptions: if we close your account without cause, or shut the service down, we refund any unused credits no matter
        when you bought them.
      </p>

      <h2>How to ask for a refund</h2>
      <ol className="ml-5 list-decimal space-y-1">
        <li>Email {mail} from the email address on your account.</li>
        <li>Tell us what you bought and roughly when.</li>
        <li>We reply within 2 business days.</li>
      </ol>
      <p>
        Approved refunds go back to the card you paid with. Your bank usually shows them within 5 to 10 business days. When a
        refund is issued, the matching credits or founder access are removed from your account.
      </p>

      <h2>During the beta</h2>
      <p>Everything is free during the beta, so there&apos;s nothing to refund yet. This policy applies once paid plans open.</p>

      <p>
        See also our <Link href="/terms">terms of service</Link> and <Link href="/pricing">pricing</Link>.
      </p>
    </LegalPage>
  );
}
