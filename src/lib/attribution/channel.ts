export type Channel = "ai" | "organic" | "paid" | "local" | "social" | "email" | "referral" | "direct";

/** Referrer hosts (or utm_source values) for AI answer engines. */
export const AI_ENGINES: { engine: string; hosts: string[] }[] = [
  { engine: "ChatGPT", hosts: ["chatgpt.com", "chat.openai.com", "openai.com"] },
  { engine: "Perplexity", hosts: ["perplexity.ai", "www.perplexity.ai"] },
  { engine: "Gemini", hosts: ["gemini.google.com", "bard.google.com"] },
  { engine: "Copilot", hosts: ["copilot.microsoft.com", "edgeservices.bing.com"] },
  { engine: "Claude", hosts: ["claude.ai"] },
  { engine: "Meta AI", hosts: ["meta.ai"] },
  { engine: "You.com", hosts: ["you.com"] },
  { engine: "Phind", hosts: ["phind.com"] },
  { engine: "Poe", hosts: ["poe.com"] },
  { engine: "DeepSeek", hosts: ["chat.deepseek.com"] },
];

const SEARCH_HOSTS = ["google.", "bing.com", "duckduckgo.com", "search.yahoo.com", "yandex.", "baidu.com", "ecosia.org", "search.brave.com"];
const SOCIAL_HOSTS = ["facebook.com", "instagram.com", "linkedin.com", "lnkd.in", "t.co", "twitter.com", "x.com", "youtube.com", "tiktok.com", "pinterest.com", "reddit.com", "threads.net"];
const MAPS_HOSTS = ["maps.google.", "google.com/maps", "maps.apple.com"];

function hostOf(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return value.toLowerCase();
  }
}

export function aiEngineFor(value: string | null | undefined): string | null {
  const host = hostOf(value);
  if (!host) return null;
  const match = AI_ENGINES.find((e) => e.hosts.some((h) => host === h || host.endsWith(`.${h}`)));
  return match?.engine ?? null;
}

/**
 * Classify a visit the way analytics tools do, but with AI engines split out.
 * Order matters: explicit UTMs win, then the referrer.
 */
export function classifyVisit(input: {
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
}): { channel: Channel; aiEngine: string | null } {
  const source = (input.utmSource ?? "").toLowerCase();
  const medium = (input.utmMedium ?? "").toLowerCase();
  const referrer = input.referrer ?? "";

  const aiFromUtm = aiEngineFor(source.includes(".") ? source : `${source}.com`) ?? (source.includes("chatgpt") ? "ChatGPT" : null);
  const aiFromRef = aiEngineFor(referrer);
  if (aiFromUtm || aiFromRef) return { channel: "ai", aiEngine: aiFromUtm ?? aiFromRef };

  if (/^(cpc|ppc|paid|paidsearch|paid_search|cpm|display)$/.test(medium) || referrer.includes("gclid=")) {
    return { channel: "paid", aiEngine: null };
  }
  if (source.includes("gbp") || source.includes("google_business") || medium.includes("gbp") || MAPS_HOSTS.some((h) => referrer.includes(h))) {
    return { channel: "local", aiEngine: null };
  }
  if (medium === "email" || source.includes("newsletter")) return { channel: "email", aiEngine: null };
  if (medium === "social" || SOCIAL_HOSTS.some((h) => hostOf(referrer).endsWith(h)) || SOCIAL_HOSTS.some((h) => source.includes(h.split(".")[0]))) {
    return { channel: "social", aiEngine: null };
  }
  if (medium === "organic" || SEARCH_HOSTS.some((h) => hostOf(referrer).includes(h))) {
    return { channel: "organic", aiEngine: null };
  }
  if (referrer) return { channel: "referral", aiEngine: null };
  return { channel: "direct", aiEngine: null };
}

/** Map GA4's default channel group names onto our channels. */
export function channelFromGa4Group(group: string | null): Channel | null {
  if (!group) return null;
  const g = group.toLowerCase();
  if (g.includes("organic search")) return "organic";
  if (g.includes("paid")) return "paid";
  if (g.includes("social")) return "social";
  if (g.includes("email")) return "email";
  if (g.includes("referral")) return "referral";
  if (g.includes("direct")) return "direct";
  if (g.includes("ai") || g.includes("llm")) return "ai";
  return null;
}
