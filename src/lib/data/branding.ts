import { dbGet, dbRun, nowIso } from "@/lib/db/client";
import { billingEnforced, isFounder } from "@/lib/billing/credits";

export type Branding = {
  company: string | null;
  website: string | null;
  email: string | null;
  phone: string | null;
  color: string | null;
  logo_data: string | null;
};

export const MAX_LOGO_BYTES = 300_000;
export const DEFAULT_COLOR = "#f2613a";

export async function getBranding(userId: string): Promise<Branding | null> {
  return (await dbGet<Branding>("SELECT company, website, email, phone, color, logo_data FROM branding WHERE user_id = ?", [userId])) ?? null;
}

export async function saveBranding(userId: string, input: Omit<Branding, "logo_data">, logo?: { data: string } | "remove"): Promise<void> {
  const color = input.color && /^#[0-9a-f]{6}$/i.test(input.color) ? input.color.toLowerCase() : null;
  const clean = (v: string | null, max = 120) => (v ?? "").trim().slice(0, max) || null;
  const prev = await getBranding(userId);
  const logoData = logo === "remove" ? null : logo ? logo.data : (prev?.logo_data ?? null);
  await dbRun("DELETE FROM branding WHERE user_id = ?", [userId]);
  await dbRun("INSERT INTO branding (user_id, company, website, email, phone, color, logo_data, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
    userId,
    clean(input.company),
    clean(input.website),
    clean(input.email),
    clean(input.phone, 40),
    color,
    logoData,
    nowIso(),
  ]);
}

/** Reads a PNG or JPEG upload into a data URL. Other formats can't be drawn in PDFs. */
export async function logoFromFile(file: File): Promise<{ data: string }> {
  if (file.size > MAX_LOGO_BYTES) throw new Error("Logos can be up to 300 KB. Try a smaller PNG or JPG.");
  const buf = Buffer.from(await file.arrayBuffer());
  const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (!isPng && !isJpg) throw new Error("Upload a PNG or JPG logo.");
  return { data: `data:image/${isPng ? "png" : "jpeg"};base64,${buf.toString("base64")}` };
}

/** Free accounts get a small "Prepared with Search First Digital" line once billing is live. */
export async function canWhiteLabel(userId: string): Promise<boolean> {
  if (!billingEnforced() || (await isFounder(userId))) return true;
  return Boolean(await dbGet("SELECT id FROM credit_ledger WHERE user_id = ? AND kind = 'credit' AND delta > 0 LIMIT 1", [userId]));
}
