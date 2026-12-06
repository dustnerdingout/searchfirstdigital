import type { ComponentType } from "react";
import AiCrawlers from "@/content/guides/ai-crawlers-robots-txt";
import QuickWins from "@/content/guides/search-console-quick-wins";

export type Guide = {
  slug: string;
  title: string;
  description: string;
  /** ISO date, shown as month and year. */
  published: string;
  minutes: number;
  Body: ComponentType;
};

export const GUIDES: Guide[] = [
  {
    slug: "ai-crawlers-robots-txt",
    title: "How to check if ChatGPT and other AI tools can read your site",
    description:
      "One line in robots.txt or one switch in Cloudflare can hide your site from ChatGPT, Perplexity and Claude. Here's how to find it in five minutes and what to change.",
    published: "2026-12-06",
    minutes: 6,
    Body: AiCrawlers,
  },
  {
    slug: "search-console-quick-wins",
    title: "Find quick SEO wins in Google Search Console",
    description:
      "Your best opportunities are searches you already show up for on page one or two but barely get clicks from. Here's how to find them and what to fix first.",
    published: "2026-12-06",
    minutes: 7,
    Body: QuickWins,
  },
];

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug);

export const monthYear = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
