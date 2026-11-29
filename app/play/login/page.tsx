import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { Section } from "@/components/ui/Section";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";
import { PlayLoginForm } from "@/components/game/PlayLoginForm";
import { PLAY_COOKIE, readSessionToken } from "@/lib/play-auth";
import { GAME_PAGE_PATH, PLAY_PATH } from "@/lib/game";

export const metadata: Metadata = {
  title: "Log in to play",
  description: "Club members: get a login link for the full ABC 123 & Shapes game.",
  robots: { index: false, follow: true },
};

const ERRORS: Record<string, string> = {
  expired: "That login link has expired or was already replaced. Ask for a new one below.",
  inactive: "We couldn’t find an active Club membership for that email. Check it’s the email you paid with, or join the Club.",
  unavailable: "Game login isn’t available right now. Try again in a few minutes.",
};

async function LoginStatus({ searchParams }: { searchParams: Promise<{ error?: string; signedOut?: string }> }) {
  const [{ error, signedOut }, jar] = await Promise.all([searchParams, cookies()]);
  const session = readSessionToken(jar.get(PLAY_COOKIE)?.value);

  if (session) {
    return (
      <div className="rounded-xl border-2 border-ink bg-surface p-6 shadow-sticker sm:p-8">
        <p className="font-display text-h3">You’re logged in</p>
        <p className="mt-2 text-muted">Signed in as {session.email}. The full game is unlocked on this device.</p>
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
          <ButtonLink href={PLAY_PATH}>Play the full game</ButtonLink>
          <form action="/api/play/logout" method="post">
            <button type="submit" className={buttonClasses("outline")}>Log out</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border-2 border-ink bg-surface p-6 shadow-sticker sm:p-8">
      {signedOut && <p role="status" className="mb-5 rounded-md bg-mint-soft p-4 font-medium">You’re logged out on this device.</p>}
      {error && ERRORS[error] && <p role="alert" className="mb-5 rounded-md bg-coral-soft p-4 font-medium">{ERRORS[error]}</p>}
      <PlayLoginForm />
    </div>
  );
}

export default function PlayLoginPage({ searchParams }: PageProps<"/play/login">) {
  return (
    <Section tone="alt" labelledBy="play-login-title">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h1 id="play-login-title" className="ruled text-display font-extrabold text-primary">Log in to play</h1>
          <p className="mt-6 max-w-prose text-lead">
            Club members get all 28 games in ABC 123 &amp; Shapes. Enter the email you used to join, and we’ll send a link
            that unlocks the game on this device for 30 days.
          </p>
          <p className="mt-6">
            <TextLink href={`${GAME_PAGE_PATH}#join`}>Not a member yet? Join the Club</TextLink>
          </p>
          <p className="mt-3">
            <TextLink href={PLAY_PATH}>Play the free games without logging in</TextLink>
          </p>
        </div>
        <div className="lg:col-span-7">
          <Suspense fallback={<div className="h-64 rounded-xl border-2 border-ink bg-surface" />}>
            <LoginStatus searchParams={searchParams as Promise<{ error?: string; signedOut?: string }>} />
          </Suspense>
        </div>
      </div>
    </Section>
  );
}
