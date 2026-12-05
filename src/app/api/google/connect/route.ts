import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth/session";
import { getOwnedProject } from "@/lib/data/projects";
import { authorizeUrl, googleConfigured } from "@/lib/google/oauth";
import { randomToken, sign } from "@/lib/util/secret";

const OAUTH_STATE_COOKIE = "sfd_oauth";

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));
  if (!googleConfigured()) return NextResponse.json({ error: "Google OAuth is not configured." }, { status: 500 });

  const projectId = request.nextUrl.searchParams.get("project") ?? "";
  const project = await getOwnedProject(user.id, projectId);

  // State binds the callback to this user, this project and this browser (cookie).
  const state = sign(JSON.stringify({ u: user.id, p: project.id, n: randomToken(12) }), "oauth");
  const response = NextResponse.redirect(authorizeUrl(state));
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/google",
    maxAge: 600,
  });
  return response;
}
