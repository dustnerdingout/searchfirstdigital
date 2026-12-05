import { decrypt } from "@/lib/util/secret";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/webmasters.readonly",
  "https://www.googleapis.com/auth/analytics.readonly",
];

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

/**
 * Public base URL. APP_URL wins; on Vercel, fall back to the project's production domain
 * (a system variable Vercel sets) so sitemaps and snippets never point at a local address.
 */
export function appUrl(): string {
  const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.APP_URL || (vercelDomain ? `https://${vercelDomain}` : "http://127.0.0.1:3000");
  return url.replace(/\/$/, "");
}

export function redirectUri(): string {
  return `${appUrl()}/api/google/callback`;
}

export function authorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: GOOGLE_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

async function tokenRequest(body: Record<string, string>) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      ...body,
    }),
  });
  const json = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !json.access_token) {
    throw new Error(`Google sign in failed: ${json.error_description || json.error || res.status}`);
  }
  return json;
}

export async function exchangeCode(code: string): Promise<{ accessToken: string; refreshToken: string }> {
  const json = await tokenRequest({ code, grant_type: "authorization_code", redirect_uri: redirectUri() });
  if (!json.refresh_token) throw new Error("Google did not return a refresh token. Remove the app's access in your Google account and connect again.");
  return { accessToken: json.access_token!, refreshToken: json.refresh_token };
}

export async function accessTokenFor(encryptedRefreshToken: string): Promise<string> {
  const json = await tokenRequest({ refresh_token: decrypt(encryptedRefreshToken), grant_type: "refresh_token" });
  return json.access_token!;
}

export async function googleApi<T>(accessToken: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${accessToken}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(json.error?.message || `Google API error ${res.status}`);
  return json;
}
