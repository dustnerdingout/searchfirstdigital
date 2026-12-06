/**
 * Asks AI answer engines a question with live web search turned on, using the customer's own API key.
 * Request and response shapes follow the official SDK types (openai, @google/genai, @perplexity-ai/perplexity_ai).
 */
export const ENGINES = [
  {
    id: "openai",
    name: "ChatGPT",
    company: "OpenAI",
    keyUrl: "https://platform.openai.com/api-keys",
    keyHint: "Starts with sk-",
  },
  {
    id: "gemini",
    name: "Gemini",
    company: "Google",
    keyUrl: "https://aistudio.google.com/app/apikey",
    keyHint: "Starts with AIza",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    company: "Perplexity",
    keyUrl: "https://www.perplexity.ai/account/api/keys",
    keyHint: "Starts with pplx-",
  },
] as const;

export type EngineId = (typeof ENGINES)[number]["id"];
export type Source = { url: string; title: string };
export type EngineAnswer = { text: string; sources: Source[] };

const TIMEOUT_MS = 90_000;
const SYSTEM = "Answer the way you would for a regular user. Search the web, and name specific businesses, products or websites when relevant.";

const MODELS: Record<EngineId, string> = {
  openai: process.env.OPENAI_MODEL || "gpt-5.4-mini",
  gemini: process.env.GEMINI_MODEL || "gemini-3.8-flash",
  perplexity: process.env.PERPLEXITY_MODEL || "sonar",
};

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await res.text();
  if (!res.ok) throw new EngineError(res.status, text);
  return JSON.parse(text);
}

export class EngineError extends Error {
  constructor(
    readonly status: number,
    body: string,
  ) {
    super(friendly(status, body));
  }
}

function friendly(status: number, body: string): string {
  if (status === 401 || status === 403) return "The API key was rejected. Check it in your account settings.";
  if (status === 429) return /quota|billing|credit|insufficient/i.test(body) ? "This API account is out of credit or over its quota." : "Rate limited by the provider. Try again in a minute.";
  if (status === 404) return "The model isn't available for this API key.";
  return `The provider returned an error (${status}).`;
}

type Json = Record<string, unknown>;
const arr = (v: unknown): Json[] => (Array.isArray(v) ? (v as Json[]) : []);

export async function ask(engine: EngineId, apiKey: string, question: string): Promise<EngineAnswer> {
  if (engine === "openai") {
    const data = (await post(
      "https://api.openai.com/v1/responses",
      { authorization: `Bearer ${apiKey}` },
      { model: MODELS.openai, instructions: SYSTEM, input: question, tools: [{ type: "web_search" }] },
    )) as Json;
    return parseOpenAI(data);
  }
  if (engine === "gemini") {
    const data = (await post(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODELS.gemini)}:generateContent`,
      { "x-goog-api-key": apiKey },
      {
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: question }] }],
        tools: [{ google_search: {} }],
      },
    )) as Json;
    return parseGemini(data);
  }
  const data = (await post(
    "https://api.perplexity.ai/chat/completions",
    { authorization: `Bearer ${apiKey}` },
    { model: MODELS.perplexity, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: question }] },
  )) as Json;
  return parsePerplexity(data);
}

export function parseOpenAI(data: Json): EngineAnswer {
  const parts = arr(data.output).filter((o) => o.type === "message").flatMap((o) => arr(o.content)).filter((c) => c.type === "output_text");
  const sources = parts.flatMap((c) => arr(c.annotations)).filter((a) => a.type === "url_citation").map((a) => ({ url: String(a.url), title: String(a.title ?? "") }));
  return { text: parts.map((c) => String(c.text ?? "")).join("\n").trim(), sources: dedupe(sources) };
}

export function parseGemini(data: Json): EngineAnswer {
  const cand = arr(data.candidates)[0] ?? {};
  const text = arr((cand.content as Json | undefined)?.parts).map((p) => String(p.text ?? "")).join("").trim();
  const chunks = arr((cand.groundingMetadata as Json | undefined)?.groundingChunks);
  // Gemini links through a Google redirect, so the page's domain is in the title.
  const sources = chunks.map((c) => c.web as Json | undefined).filter(Boolean).map((w) => ({ url: String(w!.uri ?? ""), title: String(w!.title ?? "") }));
  return { text, sources: dedupe(sources) };
}

export function parsePerplexity(data: Json): EngineAnswer {
  const msg = (arr(data.choices)[0]?.message ?? {}) as Json;
  const results = arr(data.search_results).map((r) => ({ url: String(r.url), title: String(r.title ?? "") }));
  const sources = results.length ? results : (Array.isArray(data.citations) ? (data.citations as string[]) : []).map((url) => ({ url, title: "" }));
  return { text: String(msg.content ?? "").trim(), sources: dedupe(sources) };
}

function dedupe(sources: Source[]): Source[] {
  const seen = new Set<string>();
  return sources.filter((s) => s.url && !seen.has(s.url) && seen.add(s.url));
}

/** Free calls that confirm a key works without spending anything. Perplexity has no free check, so it's tested on first use. */
export async function checkKey(engine: EngineId, apiKey: string): Promise<string | null> {
  const probe =
    engine === "openai"
      ? fetch("https://api.openai.com/v1/models", { headers: { authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(15_000) })
      : engine === "gemini"
        ? fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", { headers: { "x-goog-api-key": apiKey }, signal: AbortSignal.timeout(15_000) })
        : null;
  if (!probe) return null;
  try {
    const res = await probe;
    if (res.ok) return null;
    return res.status === 400 || res.status === 401 || res.status === 403 ? "That key didn't work. Check you copied all of it." : null;
  } catch {
    return null; // Network trouble shouldn't block saving.
  }
}
