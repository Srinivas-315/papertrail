// The task asks us to treat this date as "today". Change it here only.
export const TODAY = "2027-01-11";

export const DATABASE_URL = process.env.DATABASE_URL ?? "file:./dev.db";

// The time to save on history rows: the real clock time, on the TODAY date.
export function now(): Date {
  const [year, month, day] = TODAY.split("-").map(Number);
  const time = new Date();
  time.setFullYear(year, month - 1, day);
  return time;
}
