import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth/session";
import { getOwnedProject } from "@/lib/data/projects";
import { saveGoogleConnection } from "@/lib/data/insights";
import { exchangeCode } from "@/lib/google/oauth";
import { encrypt, unsign } from "@/lib/util/secret";

const OAUTH_STATE_COOKIE = "sfd_oauth";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const state = params.get("state") ?? "";
  const cookieState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const back = (path: string, reason: string) => {
    const res = NextResponse.redirect(new URL(`${path}?google=${encodeURIComponent(reason)}`, request.url));
    res.cookies.delete({ name: OAUTH_STATE_COOKIE, path: "/api/google" });
    return res;
  };

  const user = await currentUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));
  if (!state || state !== cookieState) return back("/app", "state");

  const payload = unsign(state, "oauth");
  const parsed = payload ? (JSON.parse(payload) as { u: string; p: string }) : null;
  if (!parsed || parsed.u !== user.id) return back("/app", "state");
  const project = await getOwnedProject(user.id, parsed.p);
  const settings = `/app/${project.id}/settings`;

  if (params.get("error")) return back(settings, "denied");
  const code = params.get("code");
  if (!code) return back(settings, "denied");

  try {
    const { refreshToken } = await exchangeCode(code);
    await saveGoogleConnection(project.id, encrypt(refreshToken));
  } catch (error) {
    console.error("Google OAuth callback failed", error);
    return back(settings, "failed");
  }
  return back(settings, "connected");
}
