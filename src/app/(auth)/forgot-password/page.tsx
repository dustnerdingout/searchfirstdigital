import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { ForgotForm } from "./ForgotForm";

export const metadata: Metadata = pageMeta({
  title: "Reset your password",
  description: "Get a link to reset your Search First Digital password.",
  path: "/forgot-password",
  index: false,
});

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-semibold">Reset your password</h1>
      <p className="mb-6 text-sm text-ink-soft">Enter your account email and we&apos;ll send you a link to set a new one.</p>
      <ForgotForm />
    </>
  );
}
