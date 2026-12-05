import Link from "next/link";

/** Magnifier + bars + cursor mark, drawn inline so it inherits no extra request. */
export function Mark({ size = 32, tone = "dark" }: { size?: number; tone?: "dark" | "light" }) {
  const ink = tone === "dark" ? "#171E20" : "#FEF8F1";
  const gap = tone === "dark" ? "#FEF8F1" : "#171E20";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="42" cy="42" r="29" fill="none" stroke={ink} strokeWidth="10" />
      <path d="M63 63 L86 86" stroke={ink} strokeWidth="12" strokeLinecap="round" />
      <rect x="25" y="45" width="9" height="15" rx="1.5" fill="#FB6942" />
      <rect x="37.5" y="36" width="9" height="24" rx="1.5" fill="#FB6942" />
      <rect x="50" y="25" width="9" height="30" rx="1.5" fill="#FB6942" />
      <path
        d="M52 48 L72 61 L63.5 63.5 L68.5 72.5 L63.5 75 L58.5 66 L52.5 72 Z"
        fill={ink}
        stroke={gap}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ href = "/", tone = "dark", size = 34 }: { href?: string; tone?: "dark" | "light"; size?: number }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="Search First Digital home">
      <Mark size={size} tone={tone} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[1.15rem] font-extrabold tracking-tight ${tone === "dark" ? "text-ink" : "text-cream"}`}>
          Search First
        </span>
        <span className="mt-1 flex items-center gap-1.5">
          <span className="h-[2px] w-3 rounded bg-orange" />
          <span className={`text-[0.6rem] font-semibold tracking-[0.32em] uppercase ${tone === "dark" ? "text-ink" : "text-cream"}`}>
            Digital
          </span>
          <span className="h-[2px] w-3 rounded bg-orange" />
        </span>
      </span>
    </Link>
  );
}
