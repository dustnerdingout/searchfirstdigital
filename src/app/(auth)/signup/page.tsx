import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/session";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = pageMeta({
  title: "Create account",
  description: "Create a free Search First Digital account.",
  path: "/signup",
  index: false,
});

export default async function SignupPage() {
  if (await currentUser()) redirect("/app");
  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-semibold">Start search first</h1>
      <p className="mb-6 text-sm text-ink-soft">Free to try. Add a site and run your first audit in two minutes.</p>
      <AuthForm mode="signup" />
      <p className="mt-4 text-center text-xs text-muted">
        By creating an account you agree to the <a href="/terms" className="underline">terms</a> and{" "}
        <a href="/privacy" className="underline">privacy policy</a>.
      </p>
    </>
  );
}
