import { createHash, randomBytes } from "node:crypto";
import { dbAll, dbGet, dbRun, nowIso } from "@/lib/db/client";
import { getUserByEmail, setPassword, InputError, type User } from "@/lib/data/users";

const TOKEN_TTL_MS = 60 * 60 * 1000; // links work for one hour
const MAX_REQUESTS_PER_HOUR = 3;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * Creates a single use reset token for the account with this email. Returns null when there is
 * no such account or it already asked for three links this hour; callers show the same message
 * either way, so the form never reveals which emails have accounts. Only the token's hash is stored.
 */
export async function createPasswordReset(email: string, now = Date.now()): Promise<{ user: User; token: string } | null> {
  const user = await getUserByEmail(email);
  if (!user) return null;
  const since = new Date(now - 60 * 60 * 1000).toISOString();
  const recent = await dbAll<{ token_hash: string }>("SELECT token_hash FROM password_resets WHERE user_id = ? AND created_at > ?", [user.id, since]);
  if (recent.length >= MAX_REQUESTS_PER_HOUR) return null;
  const token = randomBytes(32).toString("base64url");
  await dbRun("INSERT INTO password_resets (token_hash, user_id, expires_at, used_at, created_at) VALUES (?, ?, ?, NULL, ?)", [
    hashToken(token),
    user.id,
    new Date(now + TOKEN_TTL_MS).toISOString(),
    new Date(now).toISOString(),
  ]);
  return { user, token };
}

/** True when the token exists, is unused and has not expired. */
export async function resetTokenValid(token: string, now = Date.now()): Promise<boolean> {
  if (!token) return false;
  const row = await dbGet<{ expires_at: string; used_at: string | null }>("SELECT expires_at, used_at FROM password_resets WHERE token_hash = ?", [hashToken(token)]);
  return Boolean(row && !row.used_at && Date.parse(row.expires_at) > now);
}

/**
 * Sets a new password with a valid token, then retires every outstanding link for that account.
 * Returns the user id so the caller can sign them in.
 */
export async function completePasswordReset(token: string, password: string, now = Date.now()): Promise<string> {
  const row = await dbGet<{ user_id: string; expires_at: string; used_at: string | null }>(
    "SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?",
    [hashToken(token)],
  );
  if (!row || row.used_at || Date.parse(row.expires_at) <= now) {
    throw new InputError("This reset link has expired or was already used. Request a new one.");
  }
  await setPassword(row.user_id, password);
  await dbRun("UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL", [nowIso(), row.user_id]);
  return row.user_id;
}
