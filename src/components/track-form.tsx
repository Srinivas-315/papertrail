"use client";

import { useState } from "react";
import type { CustomerStatus } from "@/lib/customer-status";

export function TrackForm() {
  const [status, setStatus] = useState<CustomerStatus | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function lookUp(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    setError("");
    setStatus(null);
    try {
      const response = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: form.get("reference"), email: form.get("email") }),
      });
      const result = await response.json();
      if (response.ok) setStatus(result);
      else setError(result.error);
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form className="stack" onSubmit={lookUp}>
        <label>
          Order reference
          <input name="reference" placeholder="PT-1001" required />
        </label>
        <label>
          Email you ordered with
          <input name="email" type="email" required />
        </label>
        <button type="submit" disabled={loading}>
          Check my order
        </button>
      </form>

      <div aria-live="polite">
        {error && <p className="error">{error}</p>}
        {status && (
          <section>
            <h2>{status.headline}</h2>
            <p className="muted">
              {status.service}, order {status.reference}
            </p>
            <p>{status.nextStep}</p>
            <p>{status.timing}</p>
          </section>
        )}
      </div>
    </>
  );
}
