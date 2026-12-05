/** Normalize a user-entered domain or URL to an absolute https URL. */
export function toStartUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Enter a domain or URL.");
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const url = new URL(withScheme);
  url.hash = "";
  return url.toString();
}

/** Bare hostname without `www.` for display and grouping. */
export function bareHost(input: string): string {
  try {
    return new URL(toStartUrl(input)).hostname.replace(/^www\./, "");
  } catch {
    return input.trim().toLowerCase();
  }
}

/** Canonical key for de-duplicating crawl URLs: no hash, no trailing slash (except root), sorted query. */
export function urlKey(raw: string): string {
  const url = new URL(raw);
  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  const params = [...url.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b));
  url.search = "";
  for (const [k, v] of params) url.searchParams.append(k, v);
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.replace(/\/+$/, "");
  }
  return url.toString();
}

export function sameSite(a: string, b: string): boolean {
  const ha = new URL(a).hostname.replace(/^www\./, "");
  const hb = new URL(b).hostname.replace(/^www\./, "");
  return ha === hb;
}

/** Resolve an href against a base, returning null for non-http links. */
export function resolveHref(href: string, base: string): string | null {
  const value = href.trim();
  if (!value || /^(mailto|tel|javascript|data|sms):/i.test(value) || value.startsWith("#")) {
    return null;
  }
  try {
    const url = new URL(value, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

const SKIP_EXTENSIONS =
  /\.(jpe?g|png|gif|webp|avif|svg|ico|pdf|zip|gz|mp4|mov|webm|mp3|wav|css|js|json|xml|txt|woff2?|ttf|eot|docx?|xlsx?|pptx?)$/i;

export function looksLikePage(url: string): boolean {
  return !SKIP_EXTENSIONS.test(new URL(url).pathname);
}

/** Path for display: `/services/roofing` (root shows as `/`). */
export function displayPath(raw: string): string {
  try {
    const url = new URL(raw);
    return `${url.pathname}${url.search}` || "/";
  } catch {
    return raw;
  }
}
