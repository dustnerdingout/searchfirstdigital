import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/google/oauth";

// Read APP_URL at request time, not build time.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/app", "/api"] }],
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
