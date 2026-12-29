import type { Service, Stage } from "../generated/prisma/client";
import { getDueDate, workingDaysUntil } from "./due-dates";
import { STAGE_ORDER } from "./stage-rules";

type PickInput = {
  reference: string;
  service: Service;
  receivedOn: string;
  neededBy: string | null;
  stage: Stage;
  heldFrom: Stage | null;
};

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

// spareDays = working days left - steps left.
// An order with 4 steps to go and 1 day left is in more trouble than an order
// with 1 step to go and 1 day left. The lower the number, the more urgent.
function rate<T extends PickInput>(order: T, today: string) {
  const dueDate = getDueDate(order);
  // Whichever comes first: our own target or the day the customer needs it.
  const customerIsFirst = order.neededBy !== null && order.neededBy < dueDate;
  const deadline = customerIsFirst ? order.neededBy! : dueDate;

  const daysLeft = workingDaysUntil(deadline, today);
  const currentStage = order.stage === "ON_HOLD" ? (order.heldFrom ?? "RECEIVED") : order.stage;
  const stepsLeft = STAGE_ORDER.length - 1 - STAGE_ORDER.indexOf(currentStage);

  const timing =
    daysLeft < 0
      ? `${plural(-daysLeft, "working day")} late`
      : daysLeft === 0
        ? "due today"
        : `${plural(daysLeft, "working day")} left`;
  const reasons = [timing, `${plural(stepsLeft, "step")} to go`];
  if (customerIsFirst) reasons.push("customer needs it before our due date");
  if (order.stage === "ON_HOLD") reasons.push("on hold, so clear the hold first");

  return { order, deadline, spareDays: daysLeft - stepsLeft, why: reasons.join(", ") };
}

export function pickOrders<T extends PickInput>(orders: T[], today: string, limit: number) {
  const ranked = orders
    .filter((order) => order.stage !== "DELIVERED")
    .map((order) => rate(order, today))
    .sort(
      (a, b) =>
        a.spareDays - b.spareDays ||
        a.deadline.localeCompare(b.deadline) ||
        a.order.reference.localeCompare(b.order.reference),
    );
  return { picked: ranked.slice(0, limit), canWait: ranked.slice(limit) };
}
