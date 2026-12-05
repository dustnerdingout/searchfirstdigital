import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native and server-only drivers stay out of the bundle.
  serverExternalPackages: ["better-sqlite3", "pg"],
  experimental: {
    // CSV exports from Search Console and Ads can be several MB.
    serverActions: { bodySizeLimit: "16mb" },
  },
};

export default nextConfig;
