"use server";

import { redirect } from "next/navigation";
import { authenticate, createUser } from "@/lib/data/users";
import { endSession, startSession } from "@/lib/auth/session";

export type AuthState = { error?: string; email?: string };

/** Only allow same-site relative redirects after login. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/app";
}

export async function loginAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "");
  const user = await authenticate(email, String(form.get("password") ?? ""));
  if (!user) return { error: "That email and password don't match an account.", email };
  await startSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function signupAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "");
  try {
    const user = await createUser({
      email,
      password: String(form.get("password") ?? ""),
      name: String(form.get("name") ?? ""),
    });
    await startSession(user.id);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not create the account.", email };
  }
  redirect("/app?welcome=1");
}

export async function logoutAction() {
  await endSession();
  redirect("/");
}
