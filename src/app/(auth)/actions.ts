"use server";

import { redirect } from "next/navigation";
import { authenticate, createUser, InputError } from "@/lib/data/users";
import { endSession, startSession } from "@/lib/auth/session";
import { completePasswordReset, createPasswordReset } from "@/lib/auth/reset";
import { sendEmail } from "@/lib/email/send";
import { appUrl } from "@/lib/google/oauth";

export type AuthState = { error?: string; email?: string };

/** Only allow same-site relative redirects after login. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/app";
}

export async function loginAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "");
  try {
    const user = await authenticate(email, String(form.get("password") ?? ""));
    if (!user) return { error: "That email and password don't match an account.", email };
    await startSession(user.id);
  } catch (error) {
    console.error("Login failed", error);
    return { error: "We couldn't log you in right now. Please try again in a few minutes.", email };
  }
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

export type ResetRequestState = { sent?: boolean; email?: string; error?: string };

/** Emails a reset link. Always reports success, so the form never reveals which emails have accounts. */
export async function requestPasswordResetAction(_prev: ResetRequestState, form: FormData): Promise<ResetRequestState> {
  const email = String(form.get("email") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email address.", email };
  try {
    const reset = await createPasswordReset(email);
    if (reset) {
      const link = `${appUrl()}/reset-password?token=${reset.token}`;
      await sendEmail({
        to: reset.user.email,
        subject: "Reset your Search First Digital password",
        text: `Someone asked to reset the password for your Search First Digital account.\n\nSet a new password here (this link works once and expires in 1 hour):\n${link}\n\nIf you didn't ask for this, you can ignore this email. Your password won't change.`,
        html: `<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;max-width:480px;color:#1d1d1f;line-height:1.5">
  <p style="font-size:18px;font-weight:600;margin:0 0 16px">Reset your password</p>
  <p>Someone asked to reset the password for your Search First Digital account.</p>
  <p style="margin:24px 0"><a href="${link}" style="background:#f2613a;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:500;display:inline-block">Set a new password</a></p>
  <p style="color:#515154;font-size:14px">This link works once and expires in 1 hour. If you didn't ask for this, ignore this email and your password won't change.</p>
</div>`,
      });
    }
  } catch (error) {
    console.error("Password reset request failed", error);
  }
  return { sent: true, email };
}

export type ResetState = { error?: string };

export async function resetPasswordAction(_prev: ResetState, form: FormData): Promise<ResetState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  if (password !== String(form.get("confirm") ?? "")) return { error: "The two passwords don't match." };
  try {
    const userId = await completePasswordReset(token, password);
    await startSession(userId);
  } catch (error) {
    if (error instanceof InputError) return { error: error.message };
    console.error("Password reset failed", error);
    return { error: "We couldn't reset your password right now. Please try again in a few minutes." };
  }
  redirect("/app");
}
