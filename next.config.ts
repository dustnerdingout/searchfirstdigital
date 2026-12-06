import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native and server-only drivers stay out of the bundle.
  serverExternalPackages: ["better-sqlite3", "pg", "@react-pdf/renderer"],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/((?!api/leads).*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  experimental: {
    // CSV exports from Search Console and Ads can be several MB.
    serverActions: { bodySizeLimit: "16mb" },
  },
};

export default nextConfig;
