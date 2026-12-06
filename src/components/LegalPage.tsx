import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

/** Shared long form text styles for legal pages and guides. */
export const PROSE =
  "space-y-6 leading-relaxed text-ink-soft [&_h2]:mt-12 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-ink [&_h3]:mt-8 [&_h3]:font-semibold [&_h3]:text-ink [&_a]:font-medium [&_a]:text-orange-deep [&_a]:underline [&_a]:underline-offset-2 [&_code]:rounded [&_code]:bg-mist [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] [&_code]:text-ink [&_pre]:overflow-x-auto [&_pre]:rounded-2xl [&_pre]:bg-mist [&_pre]:p-5 [&_pre]:text-sm [&_pre]:leading-relaxed [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_ul>li]:ml-5 [&_ul>li]:list-disc [&_ol>li]:ml-5 [&_ol>li]:list-decimal [&_li]:mt-1.5 [&_strong]:text-ink";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-16 pb-24">
        <h1 className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-muted">Last updated {updated}</p>
        <div className={`mt-10 ${PROSE}`}>
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
