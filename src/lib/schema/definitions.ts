/**
 * Schema.org types the generator supports, with the fields Google and AI engines lean on.
 * `required` mirrors Google's rich result requirements where they exist; `recommended`
 * covers the entity facts (sameAs, address, contact) that help LLMs verify a business.
 */
export type FieldKind = "text" | "textarea" | "url" | "email" | "phone" | "number" | "list";

export type FieldDef = {
  key: string;
  label: string;
  kind: FieldKind;
  level: "required" | "recommended" | "optional";
  help?: string;
};

export type SchemaTypeDef = {
  type: SchemaType;
  label: string;
  description: string;
  fields: FieldDef[];
};

export const SCHEMA_TYPES = [
  "Organization",
  "LocalBusiness",
  "Service",
  "Product",
  "FAQPage",
  "Article",
  "WebSite",
] as const;
export type SchemaType = (typeof SCHEMA_TYPES)[number];

const ADDRESS_FIELDS: FieldDef[] = [
  { key: "streetAddress", label: "Street address", kind: "text", level: "required" },
  { key: "addressLocality", label: "City", kind: "text", level: "required" },
  { key: "addressRegion", label: "State / region", kind: "text", level: "required" },
  { key: "postalCode", label: "Postal code", kind: "text", level: "required" },
  { key: "addressCountry", label: "Country code", kind: "text", level: "recommended", help: "e.g. US" },
];

export const SCHEMA_DEFS: Record<SchemaType, SchemaTypeDef> = {
  Organization: {
    type: "Organization",
    label: "Organization",
    description: "Your brand entity. The anchor AI engines use to verify who you are.",
    fields: [
      { key: "name", label: "Legal or brand name", kind: "text", level: "required" },
      { key: "url", label: "Website URL", kind: "url", level: "required" },
      { key: "logo", label: "Logo URL", kind: "url", level: "recommended" },
      { key: "description", label: "One-sentence description", kind: "textarea", level: "recommended" },
      {
        key: "sameAs",
        label: "Profiles (one per line)",
        kind: "list",
        level: "recommended",
        help: "LinkedIn, Google Business Profile, Wikipedia, Crunchbase, social profiles",
      },
      { key: "email", label: "Contact email", kind: "email", level: "optional" },
      { key: "telephone", label: "Phone", kind: "phone", level: "optional" },
      { key: "foundingDate", label: "Founding date", kind: "text", level: "optional", help: "YYYY or YYYY-MM-DD" },
    ],
  },
  LocalBusiness: {
    type: "LocalBusiness",
    label: "Local business",
    description: "Name, address and phone that match your Google Business Profile exactly.",
    fields: [
      { key: "name", label: "Business name", kind: "text", level: "required" },
      { key: "url", label: "Website URL", kind: "url", level: "recommended" },
      { key: "telephone", label: "Phone", kind: "phone", level: "recommended" },
      ...ADDRESS_FIELDS,
      { key: "priceRange", label: "Price range", kind: "text", level: "optional", help: "e.g. $$" },
      { key: "image", label: "Photo URL", kind: "url", level: "recommended" },
      {
        key: "openingHours",
        label: "Opening hours (one per line)",
        kind: "list",
        level: "recommended",
        help: "e.g. Mo-Fr 08:00-17:00",
      },
      { key: "areaServed", label: "Areas served (one per line)", kind: "list", level: "optional" },
      { key: "sameAs", label: "Profiles (one per line)", kind: "list", level: "recommended" },
    ],
  },
  Service: {
    type: "Service",
    label: "Service",
    description: "One schema block per core service page.",
    fields: [
      { key: "name", label: "Service name", kind: "text", level: "required" },
      { key: "serviceType", label: "Service type", kind: "text", level: "recommended" },
      { key: "description", label: "Description", kind: "textarea", level: "recommended" },
      { key: "providerName", label: "Provider (your business name)", kind: "text", level: "recommended" },
      { key: "url", label: "Service page URL", kind: "url", level: "recommended" },
      { key: "areaServed", label: "Areas served (one per line)", kind: "list", level: "optional" },
    ],
  },
  Product: {
    type: "Product",
    label: "Product",
    description: "Product facts with an offer so price and availability can be quoted correctly.",
    fields: [
      { key: "name", label: "Product name", kind: "text", level: "required" },
      { key: "description", label: "Description", kind: "textarea", level: "recommended" },
      { key: "image", label: "Image URL", kind: "url", level: "recommended" },
      { key: "brand", label: "Brand", kind: "text", level: "recommended" },
      { key: "sku", label: "SKU", kind: "text", level: "optional" },
      { key: "price", label: "Price", kind: "number", level: "required" },
      { key: "priceCurrency", label: "Currency", kind: "text", level: "required", help: "e.g. USD" },
      {
        key: "availability",
        label: "Availability",
        kind: "text",
        level: "recommended",
        help: "InStock, OutOfStock, PreOrder",
      },
      { key: "url", label: "Product page URL", kind: "url", level: "recommended" },
    ],
  },
  FAQPage: {
    type: "FAQPage",
    label: "FAQ",
    description: "Question and answer pairs, written the way customers actually ask.",
    fields: [
      {
        key: "faq",
        label: "Questions and answers",
        kind: "list",
        level: "required",
        help: "One per line as: Question? | Answer",
      },
    ],
  },
  Article: {
    type: "Article",
    label: "Article",
    description: "Blog posts and guides, with author and dates for freshness and trust.",
    fields: [
      { key: "headline", label: "Headline", kind: "text", level: "required" },
      { key: "authorName", label: "Author name", kind: "text", level: "recommended" },
      { key: "authorUrl", label: "Author profile URL", kind: "url", level: "optional" },
      { key: "datePublished", label: "Date published", kind: "text", level: "recommended", help: "YYYY-MM-DD" },
      { key: "dateModified", label: "Date modified", kind: "text", level: "recommended", help: "YYYY-MM-DD" },
      { key: "image", label: "Image URL", kind: "url", level: "recommended" },
      { key: "publisherName", label: "Publisher name", kind: "text", level: "optional" },
      { key: "url", label: "Article URL", kind: "url", level: "optional" },
    ],
  },
  WebSite: {
    type: "WebSite",
    label: "Website",
    description: "Site name and search box. Helps engines show the right site name.",
    fields: [
      { key: "name", label: "Site name", kind: "text", level: "required" },
      { key: "url", label: "Home page URL", kind: "url", level: "required" },
      {
        key: "searchUrlTemplate",
        label: "Site search URL",
        kind: "url",
        level: "optional",
        help: "Use {search_term_string}, e.g. https://example.com/search?q={search_term_string}",
      },
    ],
  },
};

/** Which schema types a site should have, by business model. Used for recommendations. */
export const EXPECTED_SITE_TYPES = ["Organization", "WebSite"] as const;
export const LOCAL_TYPES = new Set([
  "LocalBusiness",
  "ProfessionalService",
  "HomeAndConstructionBusiness",
  "Plumber",
  "Electrician",
  "RoofingContractor",
  "HVACBusiness",
  "Dentist",
  "Physician",
  "LegalService",
  "Attorney",
  "AutoRepair",
  "Restaurant",
  "Store",
  "MedicalBusiness",
  "RealEstateAgent",
  "AccountingService",
  "FinancialService",
]);
