import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/google/oauth";
import { GUIDES } from "@/lib/guides";

// Read APP_URL at request time, not build time.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  const pages = ["", "/features", "/how-it-works", "/pricing", "/guides", "/privacy", "/terms", "/refunds", "/bot"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "" || path === "/guides" ? ("weekly" as const) : ("monthly" as const),
    priority: path === "" ? 1 : ["/features", "/how-it-works", "/pricing", "/guides"].includes(path) ? 0.8 : 0.4,
  }));
  const guides = GUIDES.map((g) => ({
    url: `${base}/guides/${g.slug}`,
    lastModified: g.published,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));
  return [...pages, ...guides];
}
