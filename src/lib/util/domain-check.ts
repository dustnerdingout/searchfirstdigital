import { Resolver } from "node:dns/promises";

const NOT_FOUND = new Set(["ENOTFOUND", "ENODATA", "ENONAME", "NXDOMAIN"]);

/**
 * True unless DNS clearly says the domain has no address (a typo, or a site that isn't live).
 * Checks IPv4 and IPv6, with a short timeout. Lookups that fail for other reasons (a slow or
 * busy resolver) count as found, so a DNS hiccup never blocks someone from adding a real site.
 */
export async function domainExists(host: string): Promise<boolean> {
  const resolver = new Resolver({ timeout: 3000, tries: 2 });
  const attempt = async (fn: (h: string) => Promise<string[]>) => {
    try {
      return (await fn(host)).length > 0 ? "found" : "missing";
    } catch (error) {
      return NOT_FOUND.has((error as NodeJS.ErrnoException).code ?? "") ? "missing" : "unknown";
    }
  };
  const [v4, v6] = await Promise.all([attempt((h) => resolver.resolve4(h)), attempt((h) => resolver.resolve6(h))]);
  return !(v4 === "missing" && v6 === "missing");
}

/** Turns low level network errors into a sentence a site owner can act on. */
export function friendlyReachError(raw: string, host: string): string {
  if (/ENOTFOUND|EBUSY|EAI_AGAIN|ENODATA|getaddrinfo/i.test(raw)) {
    return `We couldn't find ${host}. Check that the domain is spelled correctly and the site is live.`;
  }
  if (/ECONNREFUSED/i.test(raw)) return `${host} refused the connection. The server may be down.`;
  if (/ECONNRESET|socket hang up/i.test(raw)) return `${host} closed the connection before responding. Try again in a few minutes.`;
  if (/abort|timed? ?out|ETIMEDOUT/i.test(raw)) return `${host} took too long to respond. Try again, or check that the site loads in your browser.`;
  if (/certificate|CERT_|SSL|TLS/i.test(raw)) return `${host} has a problem with its SSL certificate, so the page couldn't be loaded securely.`;
  return `We couldn't load ${host}: ${raw}`;
}
