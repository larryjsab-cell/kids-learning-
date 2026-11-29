import { NextResponse, type NextRequest } from "next/server";
import { createSessionToken, isActiveMember, readLinkToken, sessionCookie } from "@/lib/play-auth";
import { PLAY_LOGIN_PATH, PLAY_PATH } from "@/lib/game";

/** Opens a login link from the email: checks membership again, then signs the player in. */
export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url), 303);

  const email = readLinkToken(request.nextUrl.searchParams.get("t"));
  if (!email) return to(`${PLAY_LOGIN_PATH}?error=expired`);

  const active = await isActiveMember(email);
  if (active === null) return to(`${PLAY_LOGIN_PATH}?error=unavailable`);
  if (!active) return to(`${PLAY_LOGIN_PATH}?error=inactive`);

  const session = createSessionToken(email);
  if (!session) return to(`${PLAY_LOGIN_PATH}?error=unavailable`);
  const res = to(PLAY_PATH);
  res.cookies.set(sessionCookie(session));
  return res;
}
