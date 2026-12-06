"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction, type ResetRequestState } from "../actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState<ResetRequestState, FormData>(requestPasswordResetAction, {});
  if (state.sent) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-xl bg-[#e8f5ee] px-3 py-2.5 text-sm text-good">
          If an account exists for <strong>{state.email}</strong>, we sent a link to reset the password. It expires in 1 hour.
        </p>
        <p className="text-sm text-ink-soft">No email after a few minutes? Check your spam folder, or try again.</p>
        <Link href="/login" className="btn-ghost w-full">Back to log in</Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" required autoComplete="email" defaultValue={state.email} />
      </div>
      {state.error && (
        <p role="alert" className="rounded-xl bg-[#fdecea] px-3 py-2 text-sm text-bad">{state.error}</p>
      )}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</button>
      <p className="text-center text-sm text-ink-soft">
        Remembered it? <Link className="font-semibold text-orange-deep hover:underline" href="/login">Log in</Link>
      </p>
    </form>
  );
}
