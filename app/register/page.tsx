"use client";

import { useState } from "react";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [eventName, setEventName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const digits = phone.replace(/\D/g, "");
    const trimmedEvent = eventName.trim();

    if (trimmedName.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (digits.length < 10) {
      setError("Please enter a valid phone number (at least 10 digits).");
      return;
    }
    if (trimmedEvent.length < 2) {
      setError("Please select the event you are registering for.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          phone: digits,
          eventName: trimmedEvent,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Something went wrong. Please try again.");
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <main className="page">
        <div className="card">
          <h1>You&apos;re registered 🎉</h1>
          <p className="subtitle">
            Thanks, {name.trim()}. We&apos;ll reach you on the number you provided.
          </p>
          <div className="success">Welcome to Iconclave!</div>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="card">
        <h1>Register for Iconclave</h1>
        <p className="subtitle">Enter your details to complete registration.</p>

        {error && <div className="error">{error}</div>}

        <form onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="phone">Phone number</label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              required
            />
            <div className="hint">10-digit number, with or without country code.</div>
          </div>

          <div className="field">
            <label htmlFor="eventName">Event</label>
            <input
              id="eventName"
              type="text"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="e.g. Hackathon, Panel Discussion"
              required
            />
            <div className="hint">
              Name of the Iconclave event you&apos;re attending.
            </div>
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? "Registering…" : "Register"}
          </button>
        </form>
      </div>
    </main>
  );
}
