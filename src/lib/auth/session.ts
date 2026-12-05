import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sign, unsign } from "@/lib/util/secret";
import { getUserById, type User } from "@/lib/data/users";

export const SESSION_COOKIE = "sfd_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function encodeSession(userId: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: now + MAX_AGE_SECONDS * 1000 })).toString("base64url");
  return sign(payload);
}

export function decodeSession(token: string | undefined, now = Date.now()): string | null {
  if (!token) return null;
  const payload = unsign(token);
  if (!payload) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { uid?: string; exp?: number };
    return uid && exp && exp > now ? uid : null;
  } catch {
    return null;
  }
}

export async function startSession(userId: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, encodeSession(userId), {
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

export async function currentUser(): Promise<User | null> {
  const uid = decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
  return uid ? ((await getUserById(uid)) ?? null) : null;
}

/** Use at the top of every protected page and server action. */
export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}
