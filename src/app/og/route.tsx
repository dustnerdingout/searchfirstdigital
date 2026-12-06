import { ImageResponse } from "next/og";

const size = { width: 1200, height: 630 };

/** Social share image (1200x630), referenced by every page's Open Graph and Twitter tags. */
export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#ffffff", padding: "72px 80px", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="64" height="64" viewBox="0 0 100 100">
            <circle cx="42" cy="42" r="29" fill="none" stroke="#1D1D1F" strokeWidth="10" />
            <path d="M63 63 L86 86" stroke="#1D1D1F" strokeWidth="12" strokeLinecap="round" />
            <rect x="25" y="45" width="9" height="15" rx="1.5" fill="#F2613A" />
            <rect x="37.5" y="36" width="9" height="24" rx="1.5" fill="#F2613A" />
            <rect x="50" y="25" width="9" height="30" rx="1.5" fill="#F2613A" />
          </svg>
          <div style={{ fontSize: 34, fontWeight: 700, color: "#1D1D1F", letterSpacing: -1 }}>Search First Digital</div>
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, color: "#1D1D1F", letterSpacing: -3, lineHeight: 1.05, maxWidth: 980 }}>
          Build the site people are already searching for.
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#515154" }}>SEO and AI search, in one workspace</div>
      </div>
    ),
    { ...size, headers: { "cache-control": "public, max-age=86400, s-maxage=31536000" } },
  );
}
