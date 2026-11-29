import { NextResponse } from "next/server";
import { createLinkToken, isActiveMember, normalizeEmail } from "@/lib/play-auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SENT = "If that email has an active Club membership, a login link is on its way. It works for 20 minutes.";

/** Emails a one-time login link for the game to active Club members. */
export async function POST(request: Request) {
  let body: { email?: unknown; company?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (body.company) return NextResponse.json({ message: SENT }); // honeypot

  const email = normalizeEmail(String(body.email ?? ""));
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter the email address you used to join the Club." }, { status: 422 });
  }

  const webhook = process.env.N8N_PLAY_LOGIN_WEBHOOK_URL;
  const token = process.env.N8N_WEBHOOK_TOKEN;
  const active = await isActiveMember(email);
  const link = createLinkToken(email);
  if (active === null || !webhook || !token || !link) {
    return NextResponse.json(
      { error: "Game login isn’t available right now. Email tinilearners@gmail.com and we’ll help." },
      { status: 503 },
    );
  }

  // Same answer whether or not the email is a member, so the form can't be used to look up members.
  if (!active) return NextResponse.json({ message: SENT });

  const url = `${new URL(request.url).origin}/api/play/verify?t=${encodeURIComponent(link)}`;
  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-tinilearners-token": token },
      body: JSON.stringify({ email, link: url }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`n8n responded ${res.status}`);
  } catch (err) {
    console.error("Game login email failed", err);
    return NextResponse.json({ error: "We couldn’t send the link just now. Try again in a minute." }, { status: 502 });
  }
  return NextResponse.json({ message: SENT });
}
