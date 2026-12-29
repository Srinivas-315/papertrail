import type { Urgency } from "@/lib/due-dates";
import { URGENCY_LABELS } from "@/lib/labels";

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  return <span className={`badge badge-${urgency.toLowerCase()}`}>{URGENCY_LABELS[urgency]}</span>;
}
