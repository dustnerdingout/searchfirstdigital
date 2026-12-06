import Link from "next/link";
import { LIMITS, billingSummary } from "@/lib/billing/credits";

/** One line under the audit and intent forms saying what the next run will use. */
export async function UsageHint({ userId, kind }: { userId: string; kind: "audit" | "map" }) {
  const s = await billingSummary(userId);
  const billing = <Link href="/app/billing" className="underline underline-offset-2 hover:text-ink">Billing</Link>;
  if (!s.enforced) return <>Free and unlimited during the beta. {billing}</>;
  if (s.founder) return <>Founder plan: unlimited. {billing}</>;
  if (kind === "audit") {
    const free = s.freeAuditsLeft > 0 ? `1 free audit left this month (up to ${LIMITS.freeAuditPages} pages)` : `Free audit used until ${s.resets}`;
    return <>{free}. {s.credits} credits left; 1 credit runs a {LIMITS.maxPages} page audit. {billing}</>;
  }
  return <>{s.freeMapsLeft} of {LIMITS.freeMapsPerMonth} free intent maps left this month, plus {s.maps} paid. {billing}</>;
}
