"use server";

import { redirect } from "next/navigation";
import { authenticate, createUser, InputError } from "@/lib/data/users";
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
    if (error instanceof InputError) return { error: error.message, email };
    // Server problems (database, configuration) are logged, never shown to visitors.
    console.error("Signup failed", error);
    return { error: "We couldn't create your account right now. Please try again in a few minutes.", email };
  }
  redirect("/app?welcome=1");
}

export async function logoutAction() {
  await endSession();
  redirect("/");
}
