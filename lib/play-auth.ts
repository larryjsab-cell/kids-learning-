import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Club access for the game at /play.
 *
 * There are no accounts or passwords. A parent asks for a login link with the
 * email they subscribed with; if that email is an active Club member, we email
 * a short-lived signed link. Opening it sets a signed cookie that lasts 30 days.
 * Membership is re-checked against Supabase at most once a day, so a cancelled
 * subscription locks the game again.
 */

export const PLAY_COOKIE = "tl_play";
export const LINK_TTL_SECONDS = 20 * 60;
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
export const RECHECK_SECONDS = 24 * 60 * 60;

type LinkToken = { k: "link"; e: string; x: number };
type SessionToken = { k: "session"; e: string; x: number; c: number };

const now = () => Math.floor(Date.now() / 1000);

function secret(): string | null {
  const s = process.env.GAME_SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
}

function sign(payload: object): string | null {
  const key = secret();
  if (!key) return null;
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = createHmac("sha256", key).update(body).digest("base64url");
  return `${body}.${mac}`;
}

function verify<T>(token: string | undefined | null): T | null {
  const key = secret();
  if (!key || !token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", key).update(body).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString()) as T;
  } catch {
    return null;
  }
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function createLinkToken(email: string) {
  return sign({ k: "link", e: normalizeEmail(email), x: now() + LINK_TTL_SECONDS } satisfies LinkToken);
}

export function readLinkToken(token: string | null): string | null {
  const t = verify<LinkToken>(token);
  return t && t.k === "link" && t.x > now() ? t.e : null;
}

export function createSessionToken(email: string) {
  const t = now();
  return sign({ k: "session", e: normalizeEmail(email), x: t + SESSION_TTL_SECONDS, c: t } satisfies SessionToken);
}

/** Returns the session if the cookie is valid, plus whether membership is due a re-check. */
export function readSessionToken(token: string | undefined) {
  const t = verify<SessionToken>(token);
  if (!t || t.k !== "session" || t.x <= now()) return null;
  return { email: t.e, needsRecheck: now() - t.c > RECHECK_SECONDS };
}

/** Asks the tinilearners Supabase edge function whether this email is an active Club member. */
export async function isActiveMember(email: string): Promise<boolean | null> {
  const url = process.env.TL_EDGE_URL;
  const token = process.env.TL_EDGE_TOKEN;
  if (!url || !token) return null;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-tinilearners-token": token },
      body: JSON.stringify({ action: "member_check", email: normalizeEmail(email) }),
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { active?: boolean };
    return data.active === true;
  } catch {
    return null;
  }
}

export const sessionCookie = (value: string) => ({
  name: PLAY_COOKIE,
  value,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
});
