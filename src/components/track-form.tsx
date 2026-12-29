"use client";

import { useState } from "react";
import type { CustomerStatus } from "@/lib/customer-status";
import { StageProgress } from "./stage-progress";

export function TrackForm() {
  const [status, setStatus] = useState<CustomerStatus | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [formKey, setFormKey] = useState(0);

  // A new key makes React build the form again, with empty boxes.
  function startAgain() {
    setStatus(null);
    setFormKey((key) => key + 1);
  }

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
      <form key={formKey} className="panel stack" onSubmit={lookUp}>
        <label>
          Order reference
          <input name="reference" placeholder="PT-1001" required />
        </label>
        <label>
          Email you ordered with
          <input name="email" type="email" required />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? "Checking..." : "Check my order"}
        </button>
      </form>

      <div aria-live="polite">
        {error && <p className="error">{error}</p>}
        {status && (
          <section className="panel appear">
            <h2>{status.headline}</h2>
            <p className="muted">
              {status.service}, order {status.reference}
            </p>
            <StageProgress step={status.step} paused={status.paused} />
            <p>{status.nextStep}</p>
            <p>{status.timing}</p>
            <button className="button-secondary" onClick={startAgain}>
              Check another order
            </button>
          </section>
        )}
      </div>
    </>
  );
}
