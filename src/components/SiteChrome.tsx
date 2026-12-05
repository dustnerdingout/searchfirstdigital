import Link from "next/link";
import { Logo } from "@/components/Logo";

/** Marketing header shared by the homepage and legal pages. */
export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
        <Logo size={30} />
        <nav className="flex items-center gap-7 text-sm" aria-label="Main">
          <Link href="/#features" className="hidden text-ink-soft transition-colors hover:text-ink md:inline">Features</Link>
          <Link href="/#how" className="hidden text-ink-soft transition-colors hover:text-ink md:inline">How it works</Link>
          {signedIn ? (
            <Link href="/app" className="btn-dark px-4 py-2">Open workspace</Link>
          ) : (
            <>
              <Link href="/login" className="text-ink-soft transition-colors hover:text-ink">Log in</Link>
              <Link href="/signup" className="btn-primary px-4 py-2">Start free</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const cols: [string, [string, string][]][] = [
    ["Product", [["Features", "/#features"], ["How it works", "/#how"], ["Start free", "/signup"], ["Log in", "/login"]]],
    ["Legal", [["Privacy", "/privacy"], ["Terms", "/terms"]]],
  ];
  return (
    <footer className="border-t border-line bg-mist">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo size={28} />
          <p className="mt-4 max-w-xs text-sm text-ink-soft">
            Search demand, technical health and revenue data for your site, in one place.
          </p>
        </div>
        {cols.map(([title, links]) => (
          <div key={title}>
            <p className="text-sm font-semibold text-ink">{title}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="text-ink-soft transition-colors hover:text-ink">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto w-full max-w-6xl border-t border-line px-5 py-6 text-xs text-muted">
        © {new Date().getFullYear()} Search First Digital. All rights reserved.
      </div>
    </footer>
  );
}
