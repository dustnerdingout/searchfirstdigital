import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/session";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = pageMeta({
  title: "Log in",
  description: "Log in to your Search First Digital workspace.",
  path: "/login",
  index: false,
});

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await currentUser()) redirect("/app");
  const { next } = await searchParams;
  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-semibold">Welcome back</h1>
      <p className="mb-6 text-sm text-ink-soft">Log in to your search workspace.</p>
      <AuthForm mode="login" next={typeof next === "string" ? next : undefined} />
    </>
  );
}
