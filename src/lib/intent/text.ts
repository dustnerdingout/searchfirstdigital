const STOPWORDS = new Set(
  "a an the and or of for to in on at by with from is are was be can do does how what why when where who which my your our i me you it this that vs versus near".split(
    " ",
  ),
);

/** Light English stemmer: enough to group "roofer/roofers", "repair/repairs/repairing". */
export function stem(word: string): string {
  let w = word.toLowerCase();
  if (w.length <= 3) return w;
  for (const [suffix, replacement] of [
    ["ies", "y"],
    ["ing", ""],
    ["ers", "er"],
    ["es", ""],
    ["s", ""],
  ] as const) {
    if (w.endsWith(suffix) && w.length - suffix.length >= 3) {
      w = w.slice(0, -suffix.length) + replacement;
      break;
    }
  }
  return w;
}

export function normalizeQuery(query: string): string {
  return query
    .toLowerCase()
    .replace(/[“”"'’]/g, "")
    .replace(/[^\p{L}\p{N}\s$-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokens(query: string): string[] {
  return normalizeQuery(query).split(" ").filter(Boolean);
}

/** Meaningful stemmed tokens, minus stopwords and any `exclude` tokens (e.g. the seed). */
export function coreTokens(query: string, exclude: Set<string> = new Set()): string[] {
  return tokens(query)
    .filter((t) => !STOPWORDS.has(t))
    .map(stem)
    .filter((t) => !exclude.has(t));
}

export function slugify(text: string): string {
  return normalizeQuery(text)
    .replace(/\$/g, "")
    .split(" ")
    .filter((t) => t && !["a", "an", "the", "of", "for", "to", "in", "and", "or", "my", "your"].includes(t))
    .slice(0, 6)
    .join("-")
    .replace(/-+/g, "-");
}

export function titleCase(text: string): string {
  return text.replace(/\b\w/g, (c) => c.toUpperCase());
}
