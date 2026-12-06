import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/google/oauth";

// Read APP_URL at request time, not build time.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  return ["", "/features", "/how-it-works", "/pricing", "/privacy", "/terms", "/refunds", "/bot"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/features" || path === "/how-it-works" || path === "/pricing" ? 0.8 : 0.4,
  }));
}
