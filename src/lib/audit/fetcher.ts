import { assertPublicUrl } from "@/lib/util/netguard";

export const CRAWLER_USER_AGENT =
  "Mozilla/5.0 (compatible; SearchFirstBot/1.0; +https://searchfirstdigital.com/bot)";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type FetchedResource = {
  requestedUrl: string;
  finalUrl: string;
  status: number;
  redirects: { from: string; to: string; status: number }[];
  contentType: string;
  headers: Record<string, string>;
  body: string;
  bytes: number;
  timeMs: number;
  error?: string;
};

const MAX_BYTES = 3_000_000;
const MAX_REDIRECTS = 5;

async function readCapped(res: Response): Promise<{ text: string; bytes: number }> {
  if (!res.body) {
    const text = await res.text();
    return { text, bytes: Buffer.byteLength(text) };
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > MAX_BYTES) {
      await reader.cancel();
      break;
    }
    chunks.push(value);
  }
  return { text: Buffer.concat(chunks).toString("utf8"), bytes };
}

/** Fetch a URL, following redirects manually so the chain can be reported. Never throws. */
export async function fetchResource(
  url: string,
  options: { fetchImpl?: FetchLike; timeoutMs?: number; readBody?: boolean } = {},
): Promise<FetchedResource> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const started = Date.now();
  const redirects: FetchedResource["redirects"] = [];
  let current = url;

  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      // Real network fetches (not test doubles) re-check every hop, so a redirect can't reach a private address.
      if (!options.fetchImpl) await assertPublicUrl(current);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000);
      let res: Response;
      try {
        res = await fetchImpl(current, {
          redirect: "manual",
          signal: controller.signal,
          headers: {
            "user-agent": CRAWLER_USER_AGENT,
            accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          },
        });
      } finally {
        clearTimeout(timer);
      }

      const location = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && location) {
        const next = new URL(location, current).toString();
        redirects.push({ from: current, to: next, status: res.status });
        current = next;
        continue;
      }

      const headers: Record<string, string> = {};
      res.headers.forEach((value, key) => (headers[key.toLowerCase()] = value));
      const contentType = headers["content-type"] ?? "";
      const shouldRead =
        options.readBody !== false && (/html|xml|text|json/i.test(contentType) || !contentType);
      const { text, bytes } = shouldRead ? await readCapped(res) : { text: "", bytes: 0 };

      return {
        requestedUrl: url,
        finalUrl: current,
        status: res.status,
        redirects,
        contentType,
        headers,
        body: text,
        bytes,
        timeMs: Date.now() - started,
      };
    }
    return failure(url, current, redirects, started, "Too many redirects");
  } catch (error) {
    const message =
      error instanceof Error && error.name === "AbortError"
        ? "Timed out"
        : error instanceof Error
          ? error.message
          : String(error);
    return failure(url, current, redirects, started, message);
  }
}

function failure(
  requestedUrl: string,
  finalUrl: string,
  redirects: FetchedResource["redirects"],
  started: number,
  error: string,
): FetchedResource {
  return {
    requestedUrl,
    finalUrl,
    status: 0,
    redirects,
    contentType: "",
    headers: {},
    body: "",
    bytes: 0,
    timeMs: Date.now() - started,
    error,
  };
}
