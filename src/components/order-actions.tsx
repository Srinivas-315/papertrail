"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Stage } from "@/generated/prisma/client";
import { STAGE_LABELS } from "@/lib/labels";
import { STAGE_ORDER } from "@/lib/stage-rules";

type Props = { reference: string; stage: Stage; heldFrom: Stage | null };

// Hiding buttons here only helps the team. The server checks every rule again.
export function OrderActions({ reference, stage, heldFrom }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function send(action: "next" | "hold" | "release") {
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const response = await fetch(`/api/orders/${reference}/changes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, fromStage: stage, changedBy: name, reason }),
      });
      if (response.ok) {
        setReason("");
        setSaved(true);
        router.refresh();
      } else {
        setError((await response.json()).error);
      }
    } catch {
      setError("Couldn't save the change. Try again.");
    } finally {
      setSaving(false);
    }
  }

  if (stage === "DELIVERED") return <p>This order is delivered. Nothing left to do.</p>;

  const nextStage = STAGE_ORDER[STAGE_ORDER.indexOf(stage) + 1];

  return (
    <div className="stack">
      <label>
        Your name
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>

      {stage === "ON_HOLD" ? (
        <button disabled={saving} onClick={() => send("release")}>
          Take off hold{heldFrom && ` (back to ${STAGE_LABELS[heldFrom]})`}
        </button>
      ) : (
        <>
          <button disabled={saving} onClick={() => send("next")}>
            Move to {STAGE_LABELS[nextStage]}
          </button>
          <hr />
          <label>
            Reason for hold
            <input value={reason} onChange={(event) => setReason(event.target.value)} />
          </label>
          <button className="button-secondary" disabled={saving} onClick={() => send("hold")}>
            Put on hold
          </button>
        </>
      )}

      {saved && (
        <p className="saved" role="status">
          Saved
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
