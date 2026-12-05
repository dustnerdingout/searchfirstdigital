import { SCHEMA_DEFS, type SchemaType } from "./definitions";

export type FormValues = Record<string, string>;

function lines(value: string | undefined): string[] {
  return (value ?? "")
    .split(/\r?\n/)
    .map((v) => v.trim())
    .filter(Boolean);
}

/** True when a nested object holds nothing but its `@type`. */
function isEmptyTyped(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.keys(value).every((k) => k === "@type");
}

/** Drop empty strings, empty arrays, undefined, and nested objects left with only `@type`. */
function clean<T extends Record<string, unknown>>(obj: T): T {
  for (const key of Object.keys(obj)) {
    let value = obj[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      value = clean(value as Record<string, unknown>);
    }
    if (
      value === undefined ||
      value === "" ||
      (Array.isArray(value) && value.length === 0) ||
      isEmptyTyped(value)
    ) {
      delete obj[key];
    }
  }
  return obj;
}

function str(values: FormValues, key: string): string | undefined {
  const v = values[key]?.trim();
  return v ? v : undefined;
}

/** Build a JSON-LD object from form values for one schema type. */
export function generateJsonLd(type: SchemaType, values: FormValues): Record<string, unknown> {
  const s = (k: string) => str(values, k);
  const base: Record<string, unknown> = { "@context": "https://schema.org", "@type": type };
  const siteUrl = s("url");
  if (siteUrl && (type === "Organization" || type === "LocalBusiness" || type === "WebSite")) {
    base["@id"] = `${siteUrl.replace(/\/$/, "")}/#${type.toLowerCase()}`;
  }

  switch (type) {
    case "Organization":
      return clean({
        ...base,
        name: s("name"),
        url: siteUrl,
        logo: s("logo"),
        description: s("description"),
        sameAs: lines(values.sameAs),
        email: s("email"),
        telephone: s("telephone"),
        foundingDate: s("foundingDate"),
      });
    case "LocalBusiness":
      return clean({
        ...base,
        name: s("name"),
        url: siteUrl,
        telephone: s("telephone"),
        image: s("image"),
        priceRange: s("priceRange"),
        address: {
          "@type": "PostalAddress",
          streetAddress: s("streetAddress"),
          addressLocality: s("addressLocality"),
          addressRegion: s("addressRegion"),
          postalCode: s("postalCode"),
          addressCountry: s("addressCountry"),
        },
        openingHours: lines(values.openingHours),
        areaServed: lines(values.areaServed),
        sameAs: lines(values.sameAs),
      });
    case "Service":
      return clean({
        ...base,
        name: s("name"),
        serviceType: s("serviceType"),
        description: s("description"),
        url: siteUrl,
        provider: s("providerName") ? { "@type": "Organization", name: s("providerName") } : undefined,
        areaServed: lines(values.areaServed),
      });
    case "Product": {
      const price = s("price");
      return clean({
        ...base,
        name: s("name"),
        description: s("description"),
        image: s("image"),
        sku: s("sku"),
        url: siteUrl,
        brand: s("brand") ? { "@type": "Brand", name: s("brand") } : undefined,
        offers: price
          ? clean({
              "@type": "Offer",
              price,
              priceCurrency: s("priceCurrency"),
              availability: s("availability")
                ? `https://schema.org/${s("availability")!.replace(/^https?:\/\/schema\.org\//, "")}`
                : undefined,
              url: siteUrl,
            })
          : undefined,
      });
    }
    case "FAQPage":
      return clean({
        ...base,
        mainEntity: lines(values.faq)
          .map((line) => {
            const [q, ...rest] = line.split("|");
            const answer = rest.join("|").trim();
            return q?.trim() && answer
              ? {
                  "@type": "Question",
                  name: q.trim(),
                  acceptedAnswer: { "@type": "Answer", text: answer },
                }
              : null;
          })
          .filter(Boolean),
      });
    case "Article":
      return clean({
        ...base,
        headline: s("headline"),
        url: siteUrl,
        image: s("image"),
        datePublished: s("datePublished"),
        dateModified: s("dateModified"),
        author: s("authorName")
          ? clean({ "@type": "Person", name: s("authorName"), url: s("authorUrl") })
          : undefined,
        publisher: s("publisherName") ? { "@type": "Organization", name: s("publisherName") } : undefined,
      });
    case "WebSite":
      return clean({
        ...base,
        name: s("name"),
        url: siteUrl,
        potentialAction: s("searchUrlTemplate")
          ? {
              "@type": "SearchAction",
              target: s("searchUrlTemplate"),
              "query-input": "required name=search_term_string",
            }
          : undefined,
      });
  }
}

/** Wrap JSON-LD in a script tag ready to paste into a page head. */
export function toScriptTag(jsonLd: unknown): string {
  const json = JSON.stringify(jsonLd, null, 2).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

export function fieldsFor(type: SchemaType) {
  return SCHEMA_DEFS[type].fields;
}
