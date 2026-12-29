import type { Service, Stage } from "../generated/prisma/client";

// Working days each service is allowed to take.
export const TARGET_DAYS: Record<Service, number> = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
};

const AT_RISK_DAYS = 2;

export type Urgency = "LATE" | "AT_RISK" | "ON_TRACK" | "DELIVERED";

// Days are text like "2027-01-11". We always read them as UTC, so the
// computer's own time zone can't change the answer.
function toDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

function nextDay(day: string): string {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function isWorkingDay(day: string): boolean {
  const weekday = toDate(day).getUTCDay(); // 0 is Sunday, 6 is Saturday
  return weekday !== 0 && weekday !== 6;
}

// Counting starts the day after `day`, and weekends are skipped.
export function addWorkingDays(day: string, count: number): string {
  let result = day;
  let left = count;
  while (left > 0) {
    result = nextDay(result);
    if (isWorkingDay(result)) left--;
  }
  return result;
}

// Going on hold does not change the due date (see DECISIONS.md).
export function getDueDate(order: { service: Service; receivedOn: string }): string {
  return addWorkingDays(order.receivedOn, TARGET_DAYS[order.service]);
}

// "2027-01-08" < "2027-01-11" works on text because the year comes first.
export function getUrgency(
  order: { service: Service; receivedOn: string; stage: Stage },
  today: string,
): Urgency {
  if (order.stage === "DELIVERED") return "DELIVERED";

  const dueDate = getDueDate(order);
  if (dueDate < today) return "LATE";
  if (dueDate <= addWorkingDays(today, AT_RISK_DAYS)) return "AT_RISK";
  return "ON_TRACK";
}

// How many working days are left until `day`. Negative means it has passed.
export function workingDaysUntil(day: string, today: string): number {
  if (day < today) return 0 - workingDaysUntil(today, day);

  let count = 0;
  let current = today;
  while (current < day) {
    current = nextDay(current);
    if (isWorkingDay(current)) count++;
  }
  return count;
}
