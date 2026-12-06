import { dbAll, dbGet, dbRun, newId, nowIso } from "@/lib/db/client";

/**
 * Credits and plan limits.
 *
 * Everything is stored in one append only ledger, so every change to a balance has a row and a
 * reason. Kinds:
 * - credit:     bought credits. 1 runs a full audit or converts into MAPS_PER_CREDIT intent maps.
 * - map:        intent maps bought with a credit.
 * - free_audit: use of the monthly free audit (-1), or giving it back after a failed audit (+1).
 * - free_map:   use of the monthly free intent maps.
 *
 * Limits only apply when BILLING_MODE=live. Until then (the beta) everything is unlimited, but
 * usage is still recorded so the billing page shows real numbers.
 */

export const LIMITS = { freeSites: 1, freeAuditsPerMonth: 1, freeAuditPages: 50, freeMapsPerMonth: 3, maxPages: 300, mapsPerCredit: 5 };

export const CREDIT_PACKS = [
  { id: "starter", name: "Starter", price: 9, credits: 3, note: "A quarterly checkup for one site." },
  { id: "standard", name: "Standard", price: 25, credits: 10, note: "Regular audits across a few sites." },
  { id: "big", name: "Big", price: 59, credits: 30, note: "Freelancers and small agencies." },
] as const;

export const FOUNDER = { price: 49, spots: 100 };

type Kind = "credit" | "map" | "free_audit" | "free_map";
export type Charge = "beta" | "founder" | "free" | "credit" | "map";
export type Decision = { ok: true; charge: Charge; maxPages: number } | { ok: false; error: string };

export function billingEnforced(): boolean {
  return process.env.BILLING_MODE === "live";
}

function monthStart(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

export function nextResetLabel(now = new Date()): string {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return next.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}

async function sum(userId: string, kind: Kind, since?: string): Promise<number> {
  const row = await dbGet<{ total: number | string | null }>(
    `SELECT SUM(delta) AS total FROM credit_ledger WHERE user_id = ? AND kind = ?${since ? " AND created_at >= ?" : ""}`,
    since ? [userId, kind, since] : [userId, kind],
  );
  return Number(row?.total ?? 0);
}

async function add(userId: string, kind: Kind, delta: number, reason: string, ref: string | null = null): Promise<void> {
  await dbRun("INSERT INTO credit_ledger (id, user_id, kind, delta, reason, ref, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    newId(),
    userId,
    kind,
    delta,
    reason,
    ref,
    nowIso(),
  ]);
}

export async function isFounder(userId: string): Promise<boolean> {
  return Boolean(await dbGet("SELECT user_id FROM user_plans WHERE user_id = ? AND plan = 'founder'", [userId]));
}

async function hasBoughtCredits(userId: string): Promise<boolean> {
  return Boolean(await dbGet("SELECT id FROM credit_ledger WHERE user_id = ? AND kind = 'credit' AND delta > 0 LIMIT 1", [userId]));
}

export async function billingSummary(userId: string) {
  const since = monthStart();
  const [founder, credits, maps, freeAuditsUsed, freeMapsUsed] = await Promise.all([
    isFounder(userId),
    sum(userId, "credit"),
    sum(userId, "map"),
    sum(userId, "free_audit", since).then((n) => -n),
    sum(userId, "free_map", since).then((n) => -n),
  ]);
  return {
    enforced: billingEnforced(),
    founder,
    credits,
    maps,
    freeAuditsLeft: Math.max(0, LIMITS.freeAuditsPerMonth - freeAuditsUsed),
    freeMapsLeft: Math.max(0, LIMITS.freeMapsPerMonth - freeMapsUsed),
    resets: nextResetLabel(),
  };
}

export async function ledger(userId: string, limit = 50) {
  return dbAll<{ id: string; kind: Kind; delta: number; reason: string; created_at: string }>(
    "SELECT id, kind, delta, reason, created_at FROM credit_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
    [userId, limit],
  );
}

// ── Sites ──────────────────────────────────────────────────────────────────

export async function authorizeNewSite(userId: string): Promise<Decision> {
  const pass: Decision = { ok: true, charge: "beta", maxPages: LIMITS.maxPages };
  if (!billingEnforced() || (await isFounder(userId)) || (await hasBoughtCredits(userId))) return pass;
  const row = await dbGet<{ n: number | string }>("SELECT COUNT(*) AS n FROM projects WHERE user_id = ?", [userId]);
  if (Number(row?.n ?? 0) < LIMITS.freeSites) return pass;
  return { ok: false, error: "The free plan includes 1 site. Buy any credit pack to add as many sites as you like." };
}

// ── Audits ─────────────────────────────────────────────────────────────────

export async function authorizeAudit(userId: string, requestedPages: number): Promise<Decision> {
  const pages = Math.max(5, Math.min(requestedPages, LIMITS.maxPages));
  if (!billingEnforced()) return { ok: true, charge: "beta", maxPages: pages };
  if (await isFounder(userId)) return { ok: true, charge: "founder", maxPages: pages };
  const s = await billingSummary(userId);
  if (s.freeAuditsLeft > 0 && pages <= LIMITS.freeAuditPages) return { ok: true, charge: "free", maxPages: pages };
  if (s.credits >= 1) return { ok: true, charge: "credit", maxPages: pages };
  if (s.freeAuditsLeft > 0) {
    return { ok: false, error: `Free audits cover up to ${LIMITS.freeAuditPages} pages. Choose ${LIMITS.freeAuditPages} pages, or buy credits for a full ${LIMITS.maxPages} page audit.` };
  }
  return { ok: false, error: `You've used this month's free audit. Buy credits to run another now, or wait until ${s.resets}.` };
}

export async function recordAuditCharge(userId: string, auditId: string, charge: Charge): Promise<void> {
  if (charge === "credit") await add(userId, "credit", -1, "audit", auditId);
  else await add(userId, "free_audit", charge === "free" ? -1 : 0, `audit_${charge}`, auditId);
}

/** Gives back whatever a failed audit used. Safe to call more than once. */
export async function refundFailedAudit(auditId: string): Promise<void> {
  const rows = await dbAll<{ user_id: string; kind: Kind; delta: number; reason: string }>(
    "SELECT user_id, kind, delta, reason FROM credit_ledger WHERE ref = ?",
    [auditId],
  );
  if (rows.some((r) => r.reason === "refund_failed_audit")) return;
  const used = rows.find((r) => r.delta < 0 && (r.kind === "credit" || r.kind === "free_audit"));
  if (used) await add(used.user_id, used.kind, -used.delta, "refund_failed_audit", auditId);
}

// ── Intent maps ────────────────────────────────────────────────────────────

export async function authorizeIntentMap(userId: string): Promise<Decision> {
  const pass = (charge: Charge): Decision => ({ ok: true, charge, maxPages: 0 });
  if (!billingEnforced()) return pass("beta");
  if (await isFounder(userId)) return pass("founder");
  const s = await billingSummary(userId);
  if (s.freeMapsLeft > 0) return pass("free");
  if (s.maps > 0 || s.credits >= 1) return pass("map");
  return { ok: false, error: `You've used this month's ${LIMITS.freeMapsPerMonth} free intent maps. Buy credits (1 credit adds ${LIMITS.mapsPerCredit} maps), or wait until ${s.resets}.` };
}

export async function recordIntentMapCharge(userId: string, mapId: string, charge: Charge): Promise<void> {
  if (charge === "map") {
    if ((await sum(userId, "map")) < 1) {
      await add(userId, "credit", -1, "maps_pack", mapId);
      await add(userId, "map", LIMITS.mapsPerCredit, "maps_pack", mapId);
    }
    await add(userId, "map", -1, "intent_map", mapId);
  } else {
    await add(userId, "free_map", charge === "free" ? -1 : 0, `intent_map_${charge}`, mapId);
  }
}

// ── Granting (purchases, comps and tests) ──────────────────────────────────

export async function grantCredits(userId: string, credits: number, reason: "purchase" | "grant" | "refund", ref: string | null = null) {
  await add(userId, "credit", credits, reason, ref);
}

export async function grantFounder(userId: string, ref: string | null = null) {
  await dbRun("DELETE FROM user_plans WHERE user_id = ?", [userId]);
  await dbRun("INSERT INTO user_plans (user_id, plan, ref, granted_at) VALUES (?, 'founder', ?, ?)", [userId, ref, nowIso()]);
}

export async function founderSpotsLeft(): Promise<number> {
  const row = await dbGet<{ n: number | string }>("SELECT COUNT(*) AS n FROM user_plans WHERE plan = 'founder'");
  return Math.max(0, FOUNDER.spots - Number(row?.n ?? 0));
}

/** Plain English for a ledger row on the billing page. */
export function describeLedger(reason: string, kind: Kind): string {
  const map: Record<string, string> = {
    purchase: "Bought credits",
    grant: "Credits added",
    refund: "Credits refunded",
    audit: "Full audit",
    audit_free: "Free monthly audit",
    audit_beta: "Audit (free during beta)",
    audit_founder: "Audit (founder)",
    refund_failed_audit: "Returned: audit couldn't finish",
    maps_pack: kind === "credit" ? "Credit turned into 5 intent maps" : "5 intent maps added",
    intent_map: "Intent map",
    intent_map_free: "Free monthly intent map",
    intent_map_beta: "Intent map (free during beta)",
    intent_map_founder: "Intent map (founder)",
  };
  return map[reason] ?? reason;
}
