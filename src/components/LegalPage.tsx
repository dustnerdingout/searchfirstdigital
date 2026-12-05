import Link from "next/link";
import { Logo } from "@/components/Logo";

export function supportEmail(): string | null {
  return process.env.SUPPORT_EMAIL?.trim() || null;
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex h-20 w-full max-w-3xl items-center justify-between px-5">
        <Logo />
        <Link href="/signup" className="btn-primary">Start free</Link>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-6 pb-20">
        <h1 className="font-display text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
        <div className="mt-8 space-y-6 leading-relaxed text-ink-soft [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">
          {children}
        </div>
      </main>
      <footer className="mx-auto flex w-full max-w-3xl gap-5 px-5 py-8 text-sm text-muted">
        <Link href="/privacy" className="hover:text-ink">Privacy</Link>
        <Link href="/terms" className="hover:text-ink">Terms</Link>
      </footer>
    </div>
  );
}
