import type { Metadata } from "next";
import { appUrl } from "@/lib/google/oauth";

export const SITE_NAME = "Search First Digital";
export const SITE_DESCRIPTION =
  "Map real search demand, fix what blocks Google and AI engines, find gaps across paid, local and video, and tie organic queries to revenue.";

/**
 * Full metadata for one public page: title, description, canonical URL, Open Graph and
 * Twitter tags. Next.js merges metadata shallowly, so each page sends complete objects.
 * Relative URLs resolve against `metadataBase` in the root layout.
 */
export function pageMeta({
  title,
  description,
  path,
  absoluteTitle = false,
  index = true,
}: {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
  index?: boolean;
}): Metadata {
  const socialTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`;
  // Set the share image on every page: a page's own openGraph object replaces the inherited one.
  const image = { url: "/og", width: 1200, height: 630, alt: `${SITE_NAME}: build the site people are already searching for.` };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title: socialTitle, description, url: path, siteName: SITE_NAME, type: "website", locale: "en_US", images: [image] },
    twitter: { card: "summary_large_image", title: socialTitle, description, images: [image] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

/** Organization structured data, sent on every page from the root layout. */
export function organizationJsonLd() {
  const base = appUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: SITE_NAME,
    url: base,
    logo: `${base}/brand/logo.png`,
    description: SITE_DESCRIPTION,
  };
}

/** Legal details used by the terms, privacy and refund pages. */
export const LEGAL = {
  /** The registered business that operates Search First Digital as a DBA. */
  entity: "[COMPANY NAME]",
  /** State whose laws govern the terms. */
  state: "[STATE]",
  contactEmail: "hello@searchfirstdigital.com",
  updated: "December 2026",
  refundDays: 14,
};
