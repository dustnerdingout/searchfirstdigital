import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import type { AuditResult, Issue } from "@/lib/audit/types";
import type { MentionResult } from "@/lib/mentions/analyze";
import { hostOf } from "@/lib/mentions/analyze";
import { ENGINES } from "@/lib/mentions/engines";
import type { Branding } from "@/lib/data/branding";
import { DEFAULT_COLOR } from "@/lib/data/branding";
import type { Fix } from "@/lib/data/fixes";

/**
 * White label PDF reports. Uses built in Helvetica so nothing is fetched at render time.
 * No report date, by design: reports are often sent days later.
 */
type Brand = { branding: Branding | null; whiteLabel: boolean };

const INK = "#1d1d1f";
const SOFT = "#515154";
const MUTED = "#86868b";
const LINE = "#e5e5ea";
const MIST = "#f5f5f7";
const GOOD = "#1f8a4c";
const BAD = "#c4321f";
const WARN = "#a86b0c";

const s = StyleSheet.create({
  page: { paddingTop: 48, paddingBottom: 64, paddingHorizontal: 48, fontFamily: "Helvetica", fontSize: 10, color: INK, lineHeight: 1.45 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 28 },
  logo: { maxHeight: 36, maxWidth: 160, objectFit: "contain" },
  company: { fontSize: 14, fontFamily: "Helvetica-Bold" },
  contact: { fontSize: 8.5, color: MUTED, textAlign: "right" },
  eyebrow: { fontSize: 9, fontFamily: "Helvetica-Bold", textTransform: "uppercase", letterSpacing: 1 },
  h1: { fontSize: 24, fontFamily: "Helvetica-Bold", marginTop: 6, lineHeight: 1.2 },
  lead: { fontSize: 11, color: SOFT, marginTop: 8 },
  h2: { fontSize: 14, fontFamily: "Helvetica-Bold", marginTop: 26, marginBottom: 10 },
  row: { flexDirection: "row", gap: 10 },
  box: { flex: 1, backgroundColor: MIST, borderRadius: 8, padding: 12 },
  boxLabel: { fontSize: 8.5, color: MUTED },
  boxValue: { fontSize: 20, fontFamily: "Helvetica-Bold", marginTop: 2 },
  card: { borderWidth: 1, borderColor: LINE, borderRadius: 8, padding: 12, marginBottom: 8 },
  pill: { fontSize: 7.5, fontFamily: "Helvetica-Bold", textTransform: "uppercase", letterSpacing: 0.5 },
  title: { fontSize: 11, fontFamily: "Helvetica-Bold", marginTop: 3 },
  body: { color: SOFT, marginTop: 4 },
  label: { fontFamily: "Helvetica-Bold", color: INK },
  url: { fontSize: 8, color: MUTED, marginTop: 1 },
  tableRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: LINE, paddingVertical: 5 },
  footer: { position: "absolute", bottom: 28, left: 48, right: 48, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: MUTED },
});

function Frame({ brand, eyebrow, title, lead, children }: { brand: Brand; eyebrow: string; title: string; lead: string; children: ReactNode }) {
  const b = brand.branding;
  const accent = b?.color ?? DEFAULT_COLOR;
  const contact = [b?.website, b?.email, b?.phone].filter(Boolean).join("  ·  ");
  return (
    <Document title={title} author={b?.company ?? undefined} creator={b?.company ?? undefined} producer={b?.company ?? undefined}>
      <Page size="LETTER" style={s.page} wrap>
        <View style={s.header} fixed>
          {b?.logo_data ? (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={b.logo_data} style={s.logo} />
          ) : (
            <Text style={s.company}>{b?.company ?? ""}</Text>
          )}
          {contact ? <Text style={s.contact}>{contact}</Text> : null}
        </View>
        <Text style={[s.eyebrow, { color: accent }]}>{eyebrow}</Text>
        <Text style={s.h1}>{title}</Text>
        <Text style={s.lead}>{lead}</Text>
        {children}
        <View style={s.footer} fixed>
          <Text>{brand.whiteLabel ? (b?.company ?? "") : "Prepared with Search First Digital"}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

function Box({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <View style={s.box}>
      <Text style={s.boxLabel}>{label}</Text>
      <Text style={[s.boxValue, color ? { color } : {}]}>{String(value)}</Text>
    </View>
  );
}

const scoreColor = (n: number) => (n >= 80 ? GOOD : n >= 50 ? WARN : BAD);
const SEV_COLOR = { critical: BAD, warning: WARN, notice: MUTED } as const;
const SEV_ORDER = { critical: 0, warning: 1, notice: 2 } as const;
const CAT = { technical: "Technical", content: "Content", schema: "Schema", ai: "AI readiness" } as const;

function IssueBlock({ issue }: { issue: Issue }) {
  return (
    <View style={s.card} wrap={false}>
      <Text style={[s.pill, { color: SEV_COLOR[issue.severity] }]}>
        {issue.severity}  ·  {CAT[issue.category]}  ·  {issue.siteWide ? "Site wide" : `${issue.pages.length} page${issue.pages.length === 1 ? "" : "s"}`}
      </Text>
      <Text style={s.title}>{issue.title}</Text>
      <Text style={s.body}><Text style={s.label}>Why it matters: </Text>{issue.why}</Text>
      <Text style={s.body}><Text style={s.label}>How to fix: </Text>{issue.fix}</Text>
      {issue.pages.slice(0, 5).map((p) => (
        <Text key={p} style={s.url}>{p}</Text>
      ))}
      {issue.pages.length > 5 && <Text style={s.url}>and {issue.pages.length - 5} more</Text>}
    </View>
  );
}

export async function auditPdf(r: AuditResult, domain: string, brand: Brand, fixes: Fix[]): Promise<Buffer> {
  const issues = [...r.issues].sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity] || b.pages.length - a.pages.length);
  const count = (sev: Issue["severity"]) => r.issues.filter((i) => i.severity === sev).length;
  const blocked = r.robots.crawlerAccess.filter((c) => !c.allowed);
  const tracked = fixes.filter((f) => f.status !== "ignored");
  const fixed = tracked.filter((f) => f.status === "fixed");
  return renderToBuffer(
    <Frame
      brand={brand}
      eyebrow="Website audit"
      title={domain}
      lead={`${r.stats.pagesCrawled} pages checked for search engines and AI answer engines: technical health, content, structured data, speed and AI crawler access.`}
    >
      <Text style={s.h2}>Scores</Text>
      <View style={s.row}>
        <Box label="Overall" value={r.scores.overall} color={scoreColor(r.scores.overall)} />
        <Box label="Technical" value={r.scores.technical} color={scoreColor(r.scores.technical)} />
        <Box label="Content" value={r.scores.content} color={scoreColor(r.scores.content)} />
        <Box label="Schema" value={r.scores.schema} color={scoreColor(r.scores.schema)} />
        <Box label="AI readiness" value={r.scores.ai} color={scoreColor(r.scores.ai)} />
      </View>
      <View style={[s.row, { marginTop: 10 }]}>
        <Box label="Critical issues" value={count("critical")} color={count("critical") ? BAD : GOOD} />
        <Box label="Warnings" value={count("warning")} />
        <Box label="Mobile speed" value={r.pageSpeed?.performance ?? "n/a"} />
        <Box label="AI crawlers blocked" value={blocked.length} color={blocked.length ? BAD : GOOD} />
      </View>
      {tracked.length > 0 && (
        <View style={[s.card, { marginTop: 10 }]}>
          <Text style={s.title}>Progress: {fixed.length} of {tracked.length} issues fixed</Text>
          <Text style={s.body}>Each fix is confirmed by a follow up audit before it counts.</Text>
        </View>
      )}

      <Text style={s.h2}>AI and search crawler access</Text>
      {r.robots.crawlerAccess.map((c) => (
        <View key={c.agent} style={s.tableRow} wrap={false}>
          <Text style={{ width: 120, fontFamily: "Helvetica-Bold" }}>{c.agent}</Text>
          <Text style={{ flex: 1, color: SOFT }}>{c.purpose}</Text>
          <Text style={{ width: 60, textAlign: "right", color: c.allowed ? GOOD : BAD }}>{c.allowed ? "Allowed" : "Blocked"}</Text>
        </View>
      ))}
      <View style={[s.row, { marginTop: 10 }]}>
        <Box label="robots.txt" value={r.robots.found ? "Found" : "Missing"} />
        <Box label="XML sitemap" value={r.sitemap.found ? `${r.sitemap.urlCount} URLs` : "Missing"} />
        <Box label="llms.txt" value={r.llmsTxt.found ? "Found" : "Not found"} />
      </View>

      <Text style={s.h2} minPresenceAhead={120}>Issues to fix ({issues.length})</Text>
      {issues.length === 0 && <Text style={s.body}>No issues found.</Text>}
      {issues.map((i) => (
        <IssueBlock key={i.rule} issue={i} />
      ))}
    </Frame>,
  );
}

const engineName = (id: string) => ENGINES.find((e) => e.id === id)?.name ?? id;

export async function mentionsPdf(r: MentionResult, brand: Brand): Promise<Buffer> {
  return renderToBuffer(
    <Frame
      brand={brand}
      eyebrow="AI visibility check"
      title={`Is ${r.brand[0]} showing up in AI answers?`}
      lead={`${r.questions.length} customer question${r.questions.length === 1 ? "" : "s"} asked on ${r.engines.map(engineName).join(", ")} with live web search. Each answer was checked for a mention of ${r.brand.join(" or ")} and a link to ${r.domain}.`}
    >
      <Text style={s.h2}>Summary</Text>
      <View style={s.row}>
        {r.summary.map((x) => (
          <Box key={x.engine} label={`${engineName(x.engine)}: mentioned`} value={`${x.mentioned} of ${x.answered}`} color={x.mentioned ? GOOD : BAD} />
        ))}
      </View>
      <View style={[s.row, { marginTop: 10 }]}>
        {r.summary.map((x) => (
          <Box key={x.engine} label={`${engineName(x.engine)}: links to the site`} value={`${x.cited} of ${x.answered}`} />
        ))}
      </View>

      <Text style={s.h2}>Results by question</Text>
      {r.questions.map((q) => (
        <View key={q} style={s.card} wrap={false}>
          <Text style={s.title}>{q}</Text>
          {r.cells.filter((c) => c.question === q).map((c) => (
            <Text key={c.engine} style={s.body}>
              <Text style={s.label}>{engineName(c.engine)}: </Text>
              {c.error ? "No answer" : c.mentioned ? (c.cited ? "Mentioned, with a link" : "Mentioned, no link") : "Not mentioned"}
              {!c.error && c.sources.length ? `  ·  cited ${[...new Set(c.sources.map(hostOf))].slice(0, 4).join(", ")}` : ""}
            </Text>
          ))}
        </View>
      ))}

      <Text style={s.h2}>Sites the AI engines cite most</Text>
      <Text style={[s.body, { marginBottom: 6 }]}>Being listed or mentioned on these sites is often the fastest way into AI answers.</Text>
      {r.topSources.map((t) => (
        <View key={t.host} style={s.tableRow} wrap={false}>
          <Text style={{ flex: 1, fontFamily: t.you ? "Helvetica-Bold" : "Helvetica", color: t.you ? GOOD : INK }}>{t.host}{t.you ? " (this site)" : ""}</Text>
          <Text style={{ width: 80, textAlign: "right", color: SOFT }}>{t.count} answer{t.count === 1 ? "" : "s"}</Text>
        </View>
      ))}
    </Frame>,
  );
}

export function pdfResponse(buf: Buffer, filename: string): Response {
  return new Response(new Uint8Array(buf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${filename.replace(/[^a-z0-9.-]+/gi, "-")}"`,
      "cache-control": "private, no-store",
    },
  });
}
