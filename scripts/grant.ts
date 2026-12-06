/**
 * Admin tool for comps, refunds and testing until Stripe is connected.
 *
 *   npx tsx scripts/grant.ts credits someone@example.com 10
 *   npx tsx scripts/grant.ts credits someone@example.com -3 refund
 *   npx tsx scripts/grant.ts founder someone@example.com
 *   npx tsx scripts/grant.ts show someone@example.com
 *
 * Point DATABASE_URL at production to change real accounts.
 */
import { billingSummary, grantCredits, grantFounder } from "@/lib/billing/credits";
import { getUserByEmail } from "@/lib/data/users";

async function main() {
  const [cmd, email, amount, reason] = process.argv.slice(2);
  const user = email ? await getUserByEmail(email) : null;
  if (!cmd || !user) throw new Error(user === null && email ? `No account for ${email}` : "Usage: grant.ts credits|founder|show <email> [amount] [reason]");
  if (cmd === "credits") {
    const n = Number(amount);
    if (!Number.isInteger(n) || n === 0) throw new Error("Amount must be a whole number, like 10 or -3.");
    await grantCredits(user.id, n, reason === "refund" ? "refund" : reason === "purchase" ? "purchase" : "grant");
  } else if (cmd === "founder") {
    await grantFounder(user.id, "manual");
  } else if (cmd !== "show") {
    throw new Error(`Unknown command ${cmd}`);
  }
  console.log(email, await billingSummary(user.id));
  process.exit(0);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
