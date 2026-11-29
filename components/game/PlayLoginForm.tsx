"use client";

import { useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/Button";

type Status = "idle" | "sending" | "sent" | "error";

export function PlayLoginForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    if (!email) {
      setStatus("error");
      setMessage("Enter the email address you used to join the Club.");
      e.currentTarget.querySelector<HTMLInputElement>("#play-email")?.focus();
      return;
    }
    setStatus("sending");
    setMessage("");
    try {
      const res = await fetch("/api/play/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, company: data.get("company") }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) throw new Error(body.error);
      setStatus("sent");
      setMessage(body.message ?? "Check your inbox for your login link.");
    } catch (err) {
      setStatus("error");
      setMessage((err instanceof Error && err.message) || "We couldn’t send the link just now. Try again in a minute.");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded-lg border-2 border-ink bg-mint-soft p-6">
        <p className="font-display text-h3">Check your email</p>
        <p className="mt-2">{message}</p>
        <p className="mt-2 text-small text-muted">Open the link on the device your child plays on. No email? Check spam, then try again.</p>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-5">
      <div>
        <label htmlFor="play-email" className="font-semibold">Email you used to join the Club</label>
        <input
          id="play-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          required
          aria-invalid={status === "error" || undefined}
          aria-describedby={message ? "play-email-msg" : undefined}
          className="mt-2 block min-h-12 w-full rounded-md border-2 border-ink bg-surface px-4 py-3 text-body text-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 aria-[invalid=true]:border-coral"
        />
      </div>
      <div aria-hidden="true" className="absolute -left-full size-px overflow-hidden opacity-0">
        <label htmlFor="play-company">Company</label>
        <input id="play-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div aria-live="polite">
        {message && (
          <p id="play-email-msg" className="rounded-md bg-coral-soft p-4 text-small font-medium">
            {message}
          </p>
        )}
      </div>
      <button type="submit" disabled={status === "sending"} className={buttonClasses("primary", "w-full sm:w-auto")}>
        {status === "sending" ? "Sending…" : "Email me a login link"}
      </button>
    </form>
  );
}
