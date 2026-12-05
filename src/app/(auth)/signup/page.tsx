import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/session";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage() {
  if (await currentUser()) redirect("/app");
  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-bold">Start search first</h1>
      <p className="mb-6 text-sm text-ink-soft">Free to try. Add a site and run your first audit in two minutes.</p>
      <AuthForm mode="signup" />
    </>
  );
}
