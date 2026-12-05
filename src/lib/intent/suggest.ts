import type { FetchLike } from "@/lib/audit/fetcher";
import { normalizeQuery } from "./text";

export const QUESTION_MODIFIERS = ["how", "what", "why", "when", "can", "is", "does", "should"];
export const COMMERCIAL_MODIFIERS = ["best", "cost", "price", "vs", "near me", "for", "without", "reviews"];
const ALPHABET = "abcdefghijklmnopqrstuvwxyz".split("");

export type Suggestion = { query: string; source: string; rank: number };

/** Google Autocomplete (free, no key). Returns [] on any failure so expansion degrades gracefully. */
export async function googleSuggest(
  query: string,
  options: { fetchImpl?: FetchLike; hl?: string; gl?: string } = {},
): Promise<string[]> {
  const url = new URL("https://suggestqueries.google.com/complete/search");
  url.searchParams.set("client", "firefox");
  url.searchParams.set("hl", options.hl ?? "en");
  url.searchParams.set("gl", options.gl ?? "us");
  url.searchParams.set("q", query);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    const res = await (options.fetchImpl ?? fetch)(url.toString(), {
      signal: controller.signal,
      headers: { "user-agent": "Mozilla/5.0" },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return Array.isArray(data) && Array.isArray(data[1]) ? (data[1] as unknown[]).map(String) : [];
  } catch {
    return [];
  }
}

/** Build the list of autocomplete prompts for a seed. */
export function expansionPrompts(seed: string, location?: string, deep = true): string[] {
  const s = normalizeQuery(seed);
  const prompts = new Set<string>([s]);
  for (const m of QUESTION_MODIFIERS) prompts.add(`${m} ${s}`);
  for (const m of COMMERCIAL_MODIFIERS) prompts.add(m === "best" ? `best ${s}` : `${s} ${m}`);
  if (location) {
    prompts.add(`${s} ${normalizeQuery(location)}`);
    prompts.add(`${s} in ${normalizeQuery(location)}`);
  }
  if (deep) for (const letter of ALPHABET) prompts.add(`${s} ${letter}`);
  return [...prompts];
}

/**
 * Expand a seed through Autocomplete. Rank is the suggestion's best position (0 = top),
 * a rough popularity signal when no volume data is available.
 */
export async function expandSeed(
  seed: string,
  options: { location?: string; deep?: boolean; fetchImpl?: FetchLike; concurrency?: number } = {},
): Promise<Suggestion[]> {
  const prompts = expansionPrompts(seed, options.location, options.deep ?? true);
  const found = new Map<string, Suggestion>();
  let index = 0;
  const worker = async () => {
    while (index < prompts.length) {
      const prompt = prompts[index++];
      const results = await googleSuggest(prompt, { fetchImpl: options.fetchImpl });
      results.forEach((raw, rank) => {
        const query = normalizeQuery(raw);
        if (!query) return;
        const existing = found.get(query);
        if (!existing || rank < existing.rank) found.set(query, { query, source: prompt, rank });
      });
    }
  };
  await Promise.all(Array.from({ length: options.concurrency ?? 4 }, worker));
  return [...found.values()];
}
