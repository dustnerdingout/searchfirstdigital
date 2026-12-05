import { LOCAL_TYPES } from "./definitions";

export type SchemaFinding = {
  level: "error" | "warning" | "info";
  type: string;
  message: string;
};

type Node = Record<string, unknown>;

/** Flatten JSON-LD (arrays, @graph) into typed nodes. */
export function flattenNodes(input: unknown): Node[] {
  const out: Node[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(visit);
    if (!value || typeof value !== "object") return;
    const node = value as Node;
    if (node["@graph"]) visit(node["@graph"]);
    if (node["@type"]) out.push(node);
  };
  visit(input);
  return out;
}

function typesOf(node: Node): string[] {
  const t = node["@type"];
  return Array.isArray(t) ? t.map(String) : t ? [String(t)] : [];
}

function has(node: Node, key: string): boolean {
  const v = node[key];
  if (v === undefined || v === null || v === "") return false;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

function isUrl(v: unknown): boolean {
  if (typeof v !== "string") return false;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function checkUrls(node: Node, type: string, keys: string[], out: SchemaFinding[]) {
  for (const key of keys) {
    const value = node[key];
    const values = Array.isArray(value) ? value : value === undefined ? [] : [value];
    for (const v of values) {
      if (typeof v === "string" && !isUrl(v)) {
        out.push({ level: "error", type, message: `\`${key}\` should be a full URL (got "${v}").` });
      }
    }
  }
}

function requireKeys(node: Node, type: string, keys: string[], level: SchemaFinding["level"], out: SchemaFinding[]) {
  for (const key of keys) {
    if (!has(node, key)) {
      out.push({
        level,
        type,
        message: level === "error" ? `Missing required \`${key}\`.` : `Add \`${key}\` for a clearer entity.`,
      });
    }
  }
}

/** Validate one JSON-LD payload. Returns findings; an empty list means clean. */
export function validateJsonLd(input: unknown): SchemaFinding[] {
  const out: SchemaFinding[] = [];
  const root = Array.isArray(input) ? input[0] : input;
  if (root && typeof root === "object" && !Array.isArray(root)) {
    const ctx = (root as Node)["@context"];
    if (!ctx || !String(ctx).includes("schema.org")) {
      out.push({ level: "error", type: "@context", message: "`@context` should be https://schema.org." });
    }
  }
  const nodes = flattenNodes(input);
  if (nodes.length === 0) {
    out.push({ level: "error", type: "@type", message: "No `@type` found." });
    return out;
  }

  for (const node of nodes) {
    for (const type of typesOf(node)) {
      if (type === "Organization" || type === "Corporation") {
        requireKeys(node, type, ["name", "url"], "error", out);
        requireKeys(node, type, ["logo", "sameAs"], "warning", out);
        checkUrls(node, type, ["url", "logo", "sameAs"], out);
      } else if (LOCAL_TYPES.has(type)) {
        requireKeys(node, type, ["name", "address"], "error", out);
        requireKeys(node, type, ["telephone", "url", "openingHours", "sameAs", "image"], "warning", out);
        const address = node.address as Node | undefined;
        if (address && typeof address === "object") {
          requireKeys(address, "PostalAddress", ["streetAddress", "addressLocality", "postalCode"], "warning", out);
        }
        checkUrls(node, type, ["url", "image", "sameAs"], out);
      } else if (type === "Product") {
        requireKeys(node, type, ["name"], "error", out);
        if (!has(node, "offers") && !has(node, "review") && !has(node, "aggregateRating")) {
          out.push({ level: "error", type, message: "Product needs `offers`, `review`, or `aggregateRating`." });
        }
        requireKeys(node, type, ["image", "description", "brand"], "warning", out);
      } else if (type === "Offer") {
        requireKeys(node, type, ["price", "priceCurrency"], "error", out);
        requireKeys(node, type, ["availability"], "warning", out);
      } else if (type === "Service") {
        requireKeys(node, type, ["name"], "error", out);
        requireKeys(node, type, ["provider", "description", "areaServed"], "warning", out);
      } else if (type === "FAQPage") {
        const qs = Array.isArray(node.mainEntity) ? node.mainEntity : node.mainEntity ? [node.mainEntity] : [];
        if (qs.length === 0) out.push({ level: "error", type, message: "FAQPage needs at least one Question in `mainEntity`." });
      } else if (type === "Question") {
        requireKeys(node, type, ["name", "acceptedAnswer"], "error", out);
      } else if (type === "Article" || type === "BlogPosting" || type === "NewsArticle") {
        requireKeys(node, type, ["headline"], "error", out);
        requireKeys(node, type, ["author", "datePublished", "image"], "warning", out);
        requireKeys(node, type, ["dateModified"], "info", out);
      } else if (type === "WebSite") {
        requireKeys(node, type, ["name", "url"], "error", out);
      } else if (type === "BreadcrumbList") {
        requireKeys(node, type, ["itemListElement"], "error", out);
      }
    }
  }
  return out;
}

/** Parse and validate raw text pasted by a user. */
export function validateJsonLdText(text: string): { findings: SchemaFinding[]; parsed: unknown | null } {
  let source = text.trim();
  const scriptMatch = source.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
  if (scriptMatch) source = scriptMatch[1].trim();
  try {
    const parsed = JSON.parse(source) as unknown;
    return { findings: validateJsonLd(parsed), parsed };
  } catch (error) {
    return {
      parsed: null,
      findings: [
        {
          level: "error",
          type: "JSON",
          message: `Not valid JSON: ${error instanceof Error ? error.message : "parse error"}.`,
        },
      ],
    };
  }
}
