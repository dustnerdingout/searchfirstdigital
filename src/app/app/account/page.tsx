import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listKeys } from "@/lib/data/mentions";
import { DEFAULT_COLOR, canWhiteLabel, getBranding } from "@/lib/data/branding";
import { ENGINES } from "@/lib/mentions/engines";
import { KeyForm } from "./KeyForm";
import { BrandingForm } from "./BrandingForm";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser();
  const [keys, branding, whiteLabel] = await Promise.all([listKeys(user.id), getBranding(user.id), canWhiteLabel(user.id)]);
  const saved = new Map(keys.map((k) => [k.provider, k.hint]));

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/app" className="text-sm text-ink-soft hover:text-ink">← All sites</Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Account</h1>

      <section className="card mt-8 p-6" id="ai-keys">
        <h2 className="text-lg font-semibold">AI API keys</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          AI mention checks ask ChatGPT, Gemini and Perplexity your questions using your own API keys, so the provider bills your
          account directly. A typical check of 5 questions costs a few cents per engine. Add any or all of them.
        </p>
        <div className="mt-6 space-y-6">
          {ENGINES.map((e) => (
            <div key={e.id}>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">
                  {e.name} <span className="font-normal text-muted">· {e.company}</span>
                  {saved.has(e.id) && <span className="ml-2 rounded-full bg-[#e8f5ee] px-2 py-0.5 text-xs font-medium text-good">Connected</span>}
                </p>
                <a href={e.keyUrl} target="_blank" rel="noreferrer" className="text-sm text-orange-deep hover:underline">Get a {e.name} key ↗</a>
              </div>
              <KeyForm provider={e.id} name={e.name} saved={saved.get(e.id)} placeholder={e.keyHint} />
            </div>
          ))}
        </div>
        <p className="mt-6 text-xs text-muted">
          Keys are encrypted before they&apos;re stored and are only used to run checks you start. We never show them again after
          you save. To stop all use, remove the key here or delete it in the provider&apos;s dashboard.
        </p>
      </section>

      <section className="card mt-8 p-6" id="branding">
        <h2 className="text-lg font-semibold">Report branding</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          PDF reports use your name, logo and color, with no Search First Digital branding, so you can send them straight to
          clients.
          {!whiteLabel && " On the free plan, reports include a small “Prepared with Search First Digital” line. Any credit pack removes it."}
        </p>
        <div className="mt-6">
          <BrandingForm branding={branding} defaultColor={DEFAULT_COLOR} />
        </div>
      </section>
    </div>
  );
}
