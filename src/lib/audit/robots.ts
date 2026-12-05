/**
 * Minimal robots.txt parser following Google's rules: group matching by most specific
 * user-agent, longest-match wins between Allow and Disallow, `*` and `$` wildcards.
 */
export type RobotsGroup = { agents: string[]; rules: { allow: boolean; path: string }[] };
export type ParsedRobots = { groups: RobotsGroup[]; sitemaps: string[] };

export function parseRobots(text: string): ParsedRobots {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let current: RobotsGroup | null = null;
  let lastWasAgent = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const sep = line.indexOf(":");
    if (sep === -1) continue;
    const field = line.slice(0, sep).trim().toLowerCase();
    const value = line.slice(sep + 1).trim();

    if (field === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (field === "sitemap") {
      sitemaps.push(value);
    } else if ((field === "allow" || field === "disallow") && current) {
      if (field === "disallow" && value === "") continue; // empty disallow = allow all
      current.rules.push({ allow: field === "allow", path: value });
    }
  }
  return { groups, sitemaps };
}

function groupFor(robots: ParsedRobots, userAgent: string): RobotsGroup | null {
  const ua = userAgent.toLowerCase();
  let best: RobotsGroup | null = null;
  let bestLength = -1;
  for (const group of robots.groups) {
    for (const agent of group.agents) {
      if (agent !== "*" && ua.includes(agent) && agent.length > bestLength) {
        best = group;
        bestLength = agent.length;
      }
    }
  }
  if (best) return best;
  return robots.groups.find((g) => g.agents.includes("*")) ?? null;
}

function patternToRegex(pattern: string): RegExp {
  const anchored = pattern.endsWith("$");
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${body}${anchored ? "$" : ""}`);
}

/** Is `pathWithQuery` crawlable for `userAgent`? */
export function isAllowed(robots: ParsedRobots, userAgent: string, pathWithQuery: string): boolean {
  const group = groupFor(robots, userAgent);
  if (!group) return true;
  let verdict = true;
  let matchLength = -1;
  for (const rule of group.rules) {
    if (!rule.path) continue;
    if (patternToRegex(rule.path).test(pathWithQuery)) {
      const length = rule.path.length;
      if (length > matchLength || (length === matchLength && rule.allow)) {
        verdict = rule.allow;
        matchLength = length;
      }
    }
  }
  return verdict;
}

/** AI and search crawlers worth checking. `purpose` explains what blocking them costs. */
export const AI_CRAWLERS: { agent: string; engine: string; purpose: string }[] = [
  { agent: "Googlebot", engine: "Google Search", purpose: "Google rankings and AI Overviews" },
  { agent: "Bingbot", engine: "Bing / Copilot", purpose: "Bing results, Copilot, and ChatGPT search" },
  { agent: "OAI-SearchBot", engine: "ChatGPT search", purpose: "Being cited in ChatGPT search answers" },
  { agent: "ChatGPT-User", engine: "ChatGPT", purpose: "ChatGPT fetching your page when a user asks" },
  { agent: "GPTBot", engine: "OpenAI training", purpose: "Inclusion in OpenAI model training data" },
  { agent: "PerplexityBot", engine: "Perplexity", purpose: "Being cited in Perplexity answers" },
  { agent: "ClaudeBot", engine: "Claude", purpose: "Inclusion in Anthropic model data" },
  { agent: "Claude-SearchBot", engine: "Claude search", purpose: "Being cited in Claude search answers" },
  { agent: "Google-Extended", engine: "Gemini", purpose: "Use in Gemini and Vertex AI grounding" },
  { agent: "Applebot-Extended", engine: "Apple Intelligence", purpose: "Use in Apple Intelligence features" },
];

export type CrawlerAccess = {
  agent: string;
  engine: string;
  purpose: string;
  allowed: boolean;
};

export function crawlerAccess(robots: ParsedRobots | null): CrawlerAccess[] {
  return AI_CRAWLERS.map((c) => ({
    ...c,
    allowed: robots ? isAllowed(robots, c.agent, "/") : true,
  }));
}
