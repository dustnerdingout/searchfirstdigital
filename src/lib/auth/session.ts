import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sign, unsign } from "@/lib/util/secret";
import { getUserWithStamp, passwordStamp, type User } from "@/lib/data/users";

export const SESSION_COOKIE = "sfd_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function encodeSession(userId: string, now = Date.now(), stamp = ""): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: now + MAX_AGE_SECONDS * 1000, pw: stamp })).toString("base64url");
  return sign(payload);
}

/** The signed session's user id and password stamp, or null if invalid or expired. */
export function readSession(token: string | undefined, now = Date.now()): { uid: string; pw: string } | null {
  if (!token) return null;
  const payload = unsign(token);
  if (!payload) return null;
  try {
    const { uid, exp, pw } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { uid?: string; exp?: number; pw?: string };
    return uid && exp && exp > now ? { uid, pw: pw ?? "" } : null;
  } catch {
    return null;
  }
}

export function decodeSession(token: string | undefined, now = Date.now()): string | null {
  return readSession(token, now)?.uid ?? null;
}

export async function startSession(userId: string): Promise<void> {
  const stamp = (await passwordStamp(userId)) ?? "";
  (await cookies()).set(SESSION_COOKIE, encodeSession(userId, Date.now(), stamp), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Cached per request, so the layout and the page share one lookup. */
export const currentUser = cache(async (): Promise<User | null> => {
  const session = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  // A password change updates the stamp, which signs out sessions started before it.
  const found = await getUserWithStamp(session.uid);
  return found && found.stamp === session.pw ? found.user : null;
});

/** Use at the top of every protected page and server action. */
export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}
