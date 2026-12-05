import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export function supportEmail(): string | null {
  return process.env.SUPPORT_EMAIL?.trim() || null;
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-16 pb-24">
        <h1 className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-muted">Last updated {updated}</p>
        <div className="mt-10 space-y-6 leading-relaxed text-ink-soft [&_h2]:mt-12 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
