import * as cheerio from "cheerio";
import { resolveHref, sameSite } from "@/lib/util/url";
import type { FetchedResource } from "./fetcher";

export type JsonLdBlock = { types: string[]; raw: unknown; parseError?: string };

export type PageData = {
  url: string;
  finalUrl: string;
  status: number;
  redirects: FetchedResource["redirects"];
  timeMs: number;
  bytes: number;
  contentType: string;
  error?: string;
  title: string;
  metaDescription: string;
  h1s: string[];
  headings: { level: number; text: string }[];
  canonical: string | null;
  metaRobots: string;
  xRobotsTag: string;
  lang: string;
  hreflang: { lang: string; href: string }[];
  viewport: boolean;
  wordCount: number;
  internalLinks: { href: string; text: string; nofollow: boolean }[];
  externalLinks: string[];
  images: { src: string; alt: string | null }[];
  jsonLd: JsonLdBlock[];
  microdataTypes: string[];
  openGraph: Record<string, string>;
  questionHeadings: number;
  hasPhone: boolean;
  hasAddress: boolean;
  scriptCount: number;
  stylesheetCount: number;
};

function collectTypes(node: unknown, into: Set<string>) {
  if (Array.isArray(node)) {
    for (const item of node) collectTypes(item, into);
    return;
  }
  if (!node || typeof node !== "object") return;
  const record = node as Record<string, unknown>;
  const type = record["@type"];
  if (typeof type === "string") into.add(type);
  if (Array.isArray(type)) type.forEach((t) => typeof t === "string" && into.add(t));
  if (record["@graph"]) collectTypes(record["@graph"], into);
  for (const [key, value] of Object.entries(record)) {
    if (key !== "@graph" && value && typeof value === "object") collectTypes(value, into);
  }
}

export function parseJsonLd(text: string): JsonLdBlock {
  try {
    const raw = JSON.parse(text.trim()) as unknown;
    const types = new Set<string>();
    collectTypes(raw, types);
    return { types: [...types], raw };
  } catch (error) {
    return {
      types: [],
      raw: null,
      parseError: error instanceof Error ? error.message : "Invalid JSON",
    };
  }
}

const PHONE_RE = /(\+?\d{1,2}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/;

export function analyzePage(resource: FetchedResource): PageData {
  const base: PageData = {
    url: resource.requestedUrl,
    finalUrl: resource.finalUrl,
    status: resource.status,
    redirects: resource.redirects,
    timeMs: resource.timeMs,
    bytes: resource.bytes,
    contentType: resource.contentType,
    error: resource.error,
    title: "",
    metaDescription: "",
    h1s: [],
    headings: [],
    canonical: null,
    metaRobots: "",
    xRobotsTag: resource.headers["x-robots-tag"] ?? "",
    lang: "",
    hreflang: [],
    viewport: false,
    wordCount: 0,
    internalLinks: [],
    externalLinks: [],
    images: [],
    jsonLd: [],
    microdataTypes: [],
    openGraph: {},
    questionHeadings: 0,
    hasPhone: false,
    hasAddress: false,
    scriptCount: 0,
    stylesheetCount: 0,
  };
  if (!resource.body || !/html/i.test(resource.contentType || "text/html")) return base;

  const $ = cheerio.load(resource.body);
  const pageUrl = resource.finalUrl;

  base.title = $("head title").first().text().trim() || $("title").first().text().trim();
  base.metaDescription = ($('meta[name="description" i]').attr("content") ?? "").trim();
  base.metaRobots = ($('meta[name="robots" i]').attr("content") ?? "").trim().toLowerCase();
  base.lang = ($("html").attr("lang") ?? "").trim();
  base.viewport = $('meta[name="viewport" i]').length > 0;

  const canonicalHref = $('link[rel="canonical" i]').attr("href");
  base.canonical = canonicalHref ? resolveHref(canonicalHref, pageUrl) : null;

  $('link[rel="alternate" i][hreflang]').each((_, el) => {
    const href = resolveHref($(el).attr("href") ?? "", pageUrl);
    if (href) base.hreflang.push({ lang: $(el).attr("hreflang") ?? "", href });
  });

  $("h1, h2, h3, h4").each((_, el) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    const level = Number(el.tagName.slice(1));
    base.headings.push({ level, text });
    if (level === 1) base.h1s.push(text);
    if (/\?$/.test(text) || /^(how|what|why|when|where|who|which|can|do|does|is|are|should)\b/i.test(text)) {
      base.questionHeadings += 1;
    }
  });

  $('meta[property^="og:"]').each((_, el) => {
    const key = $(el).attr("property");
    const content = $(el).attr("content");
    if (key && content) base.openGraph[key] = content;
  });

  $('script[type="application/ld+json" i]').each((_, el) => {
    base.jsonLd.push(parseJsonLd($(el).contents().text()));
  });
  const micro = new Set<string>();
  $("[itemtype]").each((_, el) => {
    const t = ($(el).attr("itemtype") ?? "").split("/").pop();
    if (t) micro.add(t);
  });
  base.microdataTypes = [...micro];

  base.scriptCount = $("script[src]").length;
  base.stylesheetCount = $('link[rel="stylesheet" i]').length;

  const seenInternal = new Set<string>();
  const seenExternal = new Set<string>();
  $("a[href]").each((_, el) => {
    const href = resolveHref($(el).attr("href") ?? "", pageUrl);
    if (!href) return;
    const rel = ($(el).attr("rel") ?? "").toLowerCase();
    if (sameSite(href, pageUrl)) {
      if (seenInternal.has(href)) return;
      seenInternal.add(href);
      base.internalLinks.push({
        href,
        text: $(el).text().replace(/\s+/g, " ").trim().slice(0, 120),
        nofollow: rel.includes("nofollow"),
      });
    } else if (!seenExternal.has(href)) {
      seenExternal.add(href);
      base.externalLinks.push(href);
    }
  });

  $("img").each((_, el) => {
    const src = $(el).attr("src") ?? $(el).attr("data-src") ?? "";
    const alt = $(el).attr("alt");
    base.images.push({ src, alt: alt === undefined ? null : alt });
  });

  $("script, style, noscript, svg, template").remove();
  const text = $("body").text().replace(/\s+/g, " ").trim();
  base.wordCount = text ? text.split(" ").length : 0;
  base.hasPhone = PHONE_RE.test(text) || $('a[href^="tel:"]').length > 0;
  base.hasAddress =
    $("address").length > 0 ||
    /\b\d{2,6}\s+\w+(\s\w+)*\s(st|street|ave|avenue|rd|road|blvd|dr|drive|ln|lane|way|ct|suite)\b/i.test(text);

  return base;
}
