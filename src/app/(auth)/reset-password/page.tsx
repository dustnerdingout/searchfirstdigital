import type { Metadata } from "next";
import Link from "next/link";
import { resetTokenValid } from "@/lib/auth/reset";
import { pageMeta } from "@/lib/site";
import { ResetForm } from "./ResetForm";

export const metadata: Metadata = {
  ...pageMeta({ title: "Choose a new password", description: "Set a new password for your Search First Digital account.", path: "/reset-password", index: false }),
  // Keep the reset token out of the Referer header sent to other sites.
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";
  if (!(await resetTokenValid(value))) {
    return (
      <>
        <h1 className="mb-1 font-display text-2xl font-semibold">This link has expired</h1>
        <p className="mb-6 text-sm text-ink-soft">Reset links work once and only for 1 hour. Request a new one and we&apos;ll email it right away.</p>
        <Link href="/forgot-password" className="btn-primary w-full">Get a new link</Link>
      </>
    );
  }
  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-semibold">Choose a new password</h1>
      <p className="mb-6 text-sm text-ink-soft">You&apos;ll be logged in right after, and signed out everywhere else.</p>
      <ResetForm token={value} />
    </>
  );
}
