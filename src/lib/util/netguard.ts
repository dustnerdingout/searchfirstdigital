import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * SSRF guard for the crawler. Users type any URL, and the server fetches it, so a URL
 * (or a redirect) pointing at localhost, the private network or a cloud metadata
 * endpoint must be refused. Set ALLOW_PRIVATE_CRAWL=1 only for local development.
 */
export function isPrivateAddress(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // carrier grade NAT
      (a === 169 && b === 254) || // link local, cloud metadata
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224 // multicast and reserved
    );
  }
  if (v === 6) {
    const x = ip.toLowerCase();
    if (x === "::" || x === "::1") return true;
    const mapped = x.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(x);
  }
  return true;
}

export async function assertPublicUrl(raw: string): Promise<void> {
  if (process.env.ALLOW_PRIVATE_CRAWL === "1" && process.env.NODE_ENV !== "production") return;
  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Only http and https URLs can be crawled");
  if (url.port && !["80", "443", "8080", "8443"].includes(url.port)) throw new Error("That port can't be crawled");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new Error("That address points to a private network and can't be crawled");
  }
}
