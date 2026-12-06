import type { EngineAnswer, EngineId, Source } from "./engines";

export type Cell = {
  engine: EngineId;
  question: string;
  mentioned: boolean;
  cited: boolean;
  text: string;
  sources: Source[];
  error?: string;
};

export type MentionResult = {
  brand: string[];
  domain: string;
  engines: EngineId[];
  questions: string[];
  cells: Cell[];
  summary: { engine: EngineId; asked: number; answered: number; mentioned: number; cited: number }[];
  topSources: { host: string; count: number; you: boolean }[];
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function hostOf(source: Source): string {
  try {
    const host = new URL(source.url).hostname.replace(/^www\./, "");
    // Gemini sources go through a Google redirect; the real domain is the title.
    if (host.endsWith("vertexaisearch.cloud.google.com") && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(source.title)) return source.title.toLowerCase().replace(/^www\./, "");
    return host;
  } catch {
    return source.title.toLowerCase();
  }
}

export function isMentioned(text: string, brand: string[], domain: string): boolean {
  const names = [...brand, domain, domain.replace(/\.[a-z.]+$/i, "")].map((n) => n.trim()).filter((n) => n.length >= 3);
  return names.some((n) => new RegExp(`(^|[^a-z0-9])${esc(n)}($|[^a-z0-9])`, "i").test(text));
}

export const isOwnHost = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

export function buildCell(engine: EngineId, question: string, answer: EngineAnswer, brand: string[], domain: string): Cell {
  const cited = answer.sources.some((s) => isOwnHost(hostOf(s), domain));
  return {
    engine,
    question,
    mentioned: cited || isMentioned(answer.text, brand, domain),
    cited,
    text: answer.text.slice(0, 6000),
    sources: answer.sources.slice(0, 20),
  };
}

export function summarize(brand: string[], domain: string, engines: EngineId[], questions: string[], cells: Cell[]): MentionResult {
  const summary = engines.map((engine) => {
    const mine = cells.filter((c) => c.engine === engine);
    const ok = mine.filter((c) => !c.error);
    return { engine, asked: mine.length, answered: ok.length, mentioned: ok.filter((c) => c.mentioned).length, cited: ok.filter((c) => c.cited).length };
  });
  const counts = new Map<string, number>();
  for (const c of cells) for (const host of new Set(c.sources.map(hostOf))) counts.set(host, (counts.get(host) ?? 0) + 1);
  const topSources = [...counts.entries()]
    .map(([host, count]) => ({ host, count, you: isOwnHost(host, domain) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
  return { brand, domain, engines, questions, cells, summary, topSources };
}
