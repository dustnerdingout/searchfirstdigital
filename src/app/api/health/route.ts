import { NextResponse } from "next/server";
import { dbGet } from "@/lib/db/client";
import { googleConfigured } from "@/lib/google/oauth";
import { emailConfigured } from "@/lib/email/send";

export const dynamic = "force-dynamic";

/** Uptime check. Reports which integrations are configured, never their values. */
export async function GET() {
  const checks = {
    database: process.env.DATABASE_URL ? "postgres" : "sqlite",
    databaseOk: false,
    sessionSecret: (process.env.SESSION_SECRET ?? "").length >= 32,
    appUrl: Boolean(process.env.APP_URL),
    google: googleConfigured(),
    pageSpeedKey: Boolean(process.env.PAGESPEED_API_KEY),
    supportEmail: Boolean(process.env.SUPPORT_EMAIL),
    email: emailConfigured(),
  };
  try {
    await dbGet("SELECT 1 AS ok");
    checks.databaseOk = true;
  } catch {
    checks.databaseOk = false;
  }
  const ok = checks.databaseOk && checks.sessionSecret && checks.appUrl;
  return NextResponse.json({ ok, ...checks }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}
