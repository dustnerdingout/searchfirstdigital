import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LEGAL } from "@/lib/site";

const NAV = [
  ["Features", "/features"],
  ["How it works", "/how-it-works"],
  ["Pricing", "/pricing"],
  ["Guides", "/guides"],
] as const;

/** Marketing header shared by the homepage, feature pages and legal pages. */
export function SiteHeader({ signedIn = false, active }: { signedIn?: boolean; active?: (typeof NAV)[number][1] }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
        <Logo size={30} />
        <nav className="flex items-center gap-7 text-sm" aria-label="Main">
          {NAV.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={active === href ? "page" : undefined}
              className={`hidden transition-colors hover:text-ink md:inline ${active === href ? "font-medium text-ink" : "text-ink-soft"}`}
            >
              {label}
            </Link>
          ))}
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
    ["Product", [["Features", "/features"], ["How it works", "/how-it-works"], ["Pricing", "/pricing"], ["Start free", "/signup"], ["Log in", "/login"]]],
    ["Learn", [["Guides", "/guides"], ["Our crawler", "/bot"]]],
    ["Company", [["Contact us", `mailto:${LEGAL.contactEmail}`]]],
    ["Legal", [["Privacy policy", "/privacy"], ["Terms of service", "/terms"], ["Refund policy", "/refunds"]]],
  ];
  return (
    <footer className="border-t border-line bg-mist">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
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

/** Dark closing call to action used at the bottom of marketing pages. */
export function SiteCta({
  title = "Put search first.",
  body = "Create a free account and run your first site audit today.",
  signedIn = false,
}: {
  title?: string;
  body?: string;
  signedIn?: boolean;
}) {
  return (
    <section className="px-5 pb-24 sm:pb-32">
      <div className="mx-auto max-w-6xl rounded-[2rem] bg-ink px-8 py-16 text-center sm:py-20">
        <h2 className="text-4xl font-semibold tracking-[-0.03em] text-balance text-white sm:text-5xl">{title}</h2>
        <p className="mx-auto mt-4 max-w-lg text-lg text-white/70">{body}</p>
        <Link href={signedIn ? "/app" : "/signup"} className="btn-primary mt-8 px-6 py-3 text-base">
          {signedIn ? "Open workspace" : "Create a free account"}
        </Link>
      </div>
    </section>
  );
}
