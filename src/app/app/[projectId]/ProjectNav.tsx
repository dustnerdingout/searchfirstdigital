"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "", label: "Overview" },
  { href: "/intent", label: "Intent map", pillar: "1" },
  { href: "/audit", label: "Site audit", pillar: "2" },
  { href: "/schema", label: "Schema", pillar: "2" },
  { href: "/queries", label: "Query intel", pillar: "3" },
  { href: "/attribution", label: "Revenue", pillar: "4" },
  { href: "/settings", label: "Settings" },
];

export function ProjectNav({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const base = `/app/${projectId}`;
  return (
    <nav className="-mx-4 mb-8 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0" aria-label="Project sections">
      <ul className="flex min-w-max gap-1">
        {TABS.map((tab) => {
          const href = base + tab.href;
          const active = tab.href === "" ? pathname === base : pathname.startsWith(href);
          return (
            <li key={tab.label}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-1.5 border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${
                  active ? "border-orange text-ink" : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                {tab.pillar && (
                  <span className={`rounded px-1 text-[0.65rem] ${active ? "bg-orange text-white" : "bg-[#f1ece4] text-muted"}`}>
                    {tab.pillar}
                  </span>
                )}
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
