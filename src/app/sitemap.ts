import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/google/oauth";

// Read APP_URL at request time, not build time.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  return ["", "/signup", "/login", "/privacy", "/terms"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "" ? "weekly" : "yearly",
    priority: path === "" ? 1 : 0.4,
  }));
}
