import type { FetchLike } from "./fetcher";
import type { PageSpeedResult } from "./types";

type PsiResponse = {
  lighthouseResult?: {
    categories?: { performance?: { score?: number } };
    audits?: Record<string, { numericValue?: number }>;
  };
  loadingExperience?: {
    metrics?: Record<string, { percentile?: number }>;
  };
  error?: { message?: string };
};

/** Google PageSpeed Insights (free; an API key raises the quota). Never throws. */
export async function runPageSpeed(
  url: string,
  options: { apiKey?: string; strategy?: "mobile" | "desktop"; fetchImpl?: FetchLike } = {},
): Promise<PageSpeedResult> {
  const strategy = options.strategy ?? "mobile";
  const endpoint = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  endpoint.searchParams.set("url", url);
  endpoint.searchParams.set("strategy", strategy);
  endpoint.searchParams.set("category", "performance");
  if (options.apiKey) endpoint.searchParams.set("key", options.apiKey);

  const empty: PageSpeedResult = {
    strategy,
    performance: null,
    lcpMs: null,
    cls: null,
    inpMs: null,
    tbtMs: null,
    fieldDataAvailable: false,
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60_000);
    const res = await (options.fetchImpl ?? fetch)(endpoint.toString(), { signal: controller.signal });
    clearTimeout(timer);
    const data = (await res.json()) as PsiResponse;
    if (!res.ok || data.error) return { ...empty, error: data.error?.message ?? `HTTP ${res.status}` };
    return parsePageSpeed(data, strategy);
  } catch (error) {
    return { ...empty, error: error instanceof Error ? error.message : String(error) };
  }
}

export function parsePageSpeed(data: PsiResponse, strategy: "mobile" | "desktop"): PageSpeedResult {
  const audits = data.lighthouseResult?.audits ?? {};
  const field = data.loadingExperience?.metrics ?? {};
  const score = data.lighthouseResult?.categories?.performance?.score;
  const fieldLcp = field.LARGEST_CONTENTFUL_PAINT_MS?.percentile;
  const fieldCls = field.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile;
  const fieldInp = field.INTERACTION_TO_NEXT_PAINT?.percentile;
  return {
    strategy,
    performance: typeof score === "number" ? Math.round(score * 100) : null,
    lcpMs: fieldLcp ?? audits["largest-contentful-paint"]?.numericValue ?? null,
    // Field CLS percentile is reported ×100.
    cls: fieldCls !== undefined ? fieldCls / 100 : (audits["cumulative-layout-shift"]?.numericValue ?? null),
    inpMs: fieldInp ?? null,
    tbtMs: audits["total-blocking-time"]?.numericValue ?? null,
    fieldDataAvailable: fieldLcp !== undefined,
  };
}
