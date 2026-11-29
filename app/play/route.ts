import { NextResponse, type NextRequest } from "next/server";
import { GAME_HTML } from "@/game/shell.generated";
import { PLAY_COOKIE, createSessionToken, isActiveMember, readSessionToken, sessionCookie } from "@/lib/play-auth";
import { GAME_PAGE_PATH } from "@/lib/game";

/**
 * Serves the ABC 123 & Shapes game. Club members get the full game; everyone
 * else gets the free games (the first game in each world). Game assets are
 * static files under /play/, so the page sets <base href="/play/">.
 */
export async function GET(request: NextRequest) {
  let access: "full" | "demo" = "demo";
  let refreshed: string | null = null;
  let clear = false;

  const session = readSessionToken(request.cookies.get(PLAY_COOKIE)?.value);
  if (session) {
    access = "full";
    if (session.needsRecheck) {
      const active = await isActiveMember(session.email);
      // null = Supabase unreachable: keep the member playing rather than lock them out.
      if (active === false) {
        access = "demo";
        clear = true;
      } else if (active === true) {
        refreshed = createSessionToken(session.email);
      }
    }
  }

  const head = [
    '<base href="/play/">',
    '<meta name="robots" content="noindex">',
    `<script>window.TL_ACCESS=${JSON.stringify(access)};window.TL_UNLOCK_URL=${JSON.stringify(GAME_PAGE_PATH + "#join")};</script>`,
  ].join("\n");

  const res = new NextResponse(GAME_HTML.replace("<!--TL_HEAD-->", head), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
  if (refreshed) res.cookies.set(sessionCookie(refreshed));
  if (clear) res.cookies.delete(PLAY_COOKIE);
  return res;
}
