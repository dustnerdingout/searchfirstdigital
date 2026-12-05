import { NextResponse, type NextRequest } from "next/server";
import { getProjectByLeadKey } from "@/lib/data/projects";
import { insertLead } from "@/lib/data/insights";
import { classifyVisit } from "@/lib/attribution/channel";
import { bareHost } from "@/lib/util/url";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};
const MAX_BODY = 8 * 1024;

// Best effort per-instance throttle: 30 leads per IP per key per 10 minutes.
const hits = new Map<string, number[]>();
function throttled(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 30;
}

const str = (v: unknown, max = 500) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/leads/[leadKey]">) {
  const { leadKey } = await ctx.params;
  const project = await getProjectByLeadKey(leadKey);
  if (!project) return NextResponse.json({ error: "unknown key" }, { status: 404, headers: CORS });

  // Only accept leads sent from the project's own site (any subdomain).
  const origin = request.headers.get("origin");
  if (origin) {
    const host = bareHost(origin);
    if (host !== project.domain && !host.endsWith(`.${project.domain}`)) {
      return NextResponse.json({ error: "origin not allowed" }, { status: 403, headers: CORS });
    }
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (throttled(`${leadKey}:${ip}`)) return NextResponse.json({ error: "slow down" }, { status: 429, headers: CORS });

  const text = await request.text();
  if (text.length > MAX_BODY) return NextResponse.json({ error: "too large" }, { status: 413, headers: CORS });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text) as Record<string, unknown>;
    if (!body || typeof body !== "object") throw new Error();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400, headers: CORS });
  }

  const referrer = str(body.referrer, 1000);
  const utm = { source: str(body.utm_source, 200), medium: str(body.utm_medium, 200) };
  const { channel, aiEngine } = classifyVisit({ referrer, utmSource: utm.source, utmMedium: utm.medium });
  const value = Number(body.value);

  await insertLead(project.id, {
    landing_page: str(body.landing_page, 1000),
    referrer,
    utm_source: utm.source,
    utm_medium: utm.medium,
    utm_campaign: str(body.utm_campaign, 200),
    utm_term: str(body.utm_term, 200),
    channel,
    ai_engine: aiEngine,
    value: Number.isFinite(value) && value > 0 ? Math.min(value, 10_000_000) : 0,
    label: str(body.label, 200),
  });
  return NextResponse.json({ ok: true }, { status: 201, headers: CORS });
}
