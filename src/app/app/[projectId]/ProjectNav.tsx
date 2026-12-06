"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "", label: "Overview" },
  { href: "/intent", label: "Intent map" },
  { href: "/audit", label: "Site audit" },
  { href: "/fixes", label: "Fixes" },
  { href: "/ai-mentions", label: "AI mentions" },
  { href: "/schema", label: "Schema" },
  { href: "/queries", label: "Query intel" },
  { href: "/attribution", label: "Revenue" },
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
                className={`flex items-center border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
                  active ? "border-ink text-ink" : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
