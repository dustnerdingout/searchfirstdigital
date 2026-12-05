import { tokens } from "./text";

export type Intent = "transactional" | "commercial" | "informational" | "navigational" | "local";
export type PageType =
  | "service"
  | "pricing"
  | "comparison"
  | "guide"
  | "faq"
  | "location"
  | "product"
  | "brand";

const has = (words: string[], list: string[]) => words.some((w) => list.includes(w));
const phrase = (q: string, list: string[]) => list.some((p) => q.includes(p));

const TRANSACTIONAL = ["buy", "hire", "book", "order", "quote", "quotes", "estimate", "schedule", "appointment", "service", "services", "company", "companies", "contractor", "contractors", "agency", "install", "installation", "repair", "replacement", "rental", "shop", "store", "deal", "deals", "coupon", "discount", "free"];
const PRICE = ["cost", "costs", "price", "prices", "pricing", "rates", "rate", "fee", "fees", "cheap", "affordable", "budget", "$"];
const COMMERCIAL = ["best", "top", "review", "reviews", "rated", "compare", "comparison", "alternative", "alternatives", "vs", "versus", "worth", "recommended"];
const QUESTION = ["how", "what", "why", "when", "where", "who", "which", "can", "do", "does", "is", "are", "should", "will"];
const INFORMATIONAL = ["guide", "tips", "ideas", "examples", "meaning", "definition", "tutorial", "checklist", "steps", "learn", "diy", "signs", "benefits", "types", "process"];
const LOCAL_PHRASES = ["near me", "nearby", "near by", "in my area", "close to me", "open now"];
const NAVIGATIONAL = ["login", "log in", "sign in", "website", "phone number", "contact", "hours", "address", "careers"];

export type Classification = {
  intent: Intent;
  /** Funnel position: what the searcher is ready to do. */
  stage: "awareness" | "consideration" | "decision";
  pageType: PageType;
  question: boolean;
};

/**
 * Rule-based intent classifier. `brandTerms` marks navigational queries; `locations`
 * (city/region names) marks local intent alongside "near me" style phrases.
 */
export function classifyQuery(
  query: string,
  context: { brandTerms?: string[]; locations?: string[] } = {},
): Classification {
  const q = query.toLowerCase();
  const words = tokens(q);
  const question = has(words.slice(0, 1), QUESTION) || q.endsWith("?");
  const local =
    phrase(q, LOCAL_PHRASES) || (context.locations ?? []).some((l) => l && q.includes(l.toLowerCase()));
  const brand = (context.brandTerms ?? []).some((b) => b && q.includes(b.toLowerCase()));
  const price = has(words, PRICE) || /\$\d/.test(q);

  if (brand && (phrase(q, NAVIGATIONAL) || words.length <= 3)) {
    return { intent: "navigational", stage: "decision", pageType: "brand", question };
  }
  if (has(words, COMMERCIAL)) {
    return { intent: "commercial", stage: "consideration", pageType: "comparison", question };
  }
  if (question && !price) {
    return {
      intent: "informational",
      stage: "awareness",
      // "how to …" wants a walkthrough; other specific questions want a short answer.
      pageType: q.startsWith("how to") || words.length < 5 ? "guide" : "faq",
      question,
    };
  }
  if (price) {
    return { intent: "commercial", stage: "consideration", pageType: "pricing", question };
  }
  if (local) {
    return { intent: "local", stage: "decision", pageType: "location", question };
  }
  if (has(words, TRANSACTIONAL)) {
    return { intent: "transactional", stage: "decision", pageType: "service", question };
  }
  if (has(words, INFORMATIONAL)) {
    return { intent: "informational", stage: "awareness", pageType: "guide", question };
  }
  // Short head terms ("roof repair") read as service demand; longer ones as research.
  return words.length <= 3
    ? { intent: "transactional", stage: "decision", pageType: "service", question }
    : { intent: "informational", stage: "awareness", pageType: "guide", question };
}

export const PAGE_TYPE_INFO: Record<PageType, { label: string; section: string; schema: string[] }> = {
  service: { label: "Service page", section: "services", schema: ["Service", "FAQPage"] },
  pricing: { label: "Pricing page", section: "pricing", schema: ["Service", "FAQPage"] },
  comparison: { label: "Comparison page", section: "compare", schema: ["Article", "FAQPage"] },
  guide: { label: "Guide", section: "guides", schema: ["Article", "FAQPage"] },
  faq: { label: "FAQ answer", section: "faq", schema: ["FAQPage"] },
  location: { label: "Location page", section: "locations", schema: ["LocalBusiness", "Service"] },
  product: { label: "Product page", section: "products", schema: ["Product"] },
  brand: { label: "Brand / about page", section: "", schema: ["Organization"] },
};
