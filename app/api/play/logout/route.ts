import { NextResponse } from "next/server";
import { PLAY_COOKIE } from "@/lib/play-auth";
import { PLAY_LOGIN_PATH } from "@/lib/game";

export async function POST(request: Request) {
  const res = NextResponse.redirect(new URL(`${PLAY_LOGIN_PATH}?signedOut=1`, request.url), 303);
  res.cookies.delete(PLAY_COOKIE);
  return res;
}
