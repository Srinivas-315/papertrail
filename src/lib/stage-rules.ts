import type { Stage } from "../generated/prisma/client";

// The normal path of an order. ON_HOLD is not here because it is a pause,
// not a step.
export const STAGE_ORDER: Stage[] = [
  "RECEIVED",
  "DOCS_CHECKED",
  "SUBMITTED",
  "ISSUED",
  "DELIVERED",
];

// Position on the path: 0 is Received, 4 is Delivered. An order on hold keeps
// the position it had before the hold.
export function getStep(order: { stage: Stage; heldFrom: Stage | null }): number {
  const stage = order.stage === "ON_HOLD" ? (order.heldFrom ?? "RECEIVED") : order.stage;
  return STAGE_ORDER.indexOf(stage);
}

// The parts of an order that a move can change.
export type StageState = {
  stage: Stage;
  heldFrom: Stage | null;
  holdReason: string | null;
};

// Thrown when a move is not allowed. The message is safe to show to the team.
export class RuleError extends Error {}

export function moveToNextStage(order: StageState): StageState {
  if (order.stage === "ON_HOLD") {
    throw new RuleError("This order is on hold. Take it off hold first.");
  }
  if (order.stage === "DELIVERED") {
    throw new RuleError("This order is already delivered.");
  }
  const next = STAGE_ORDER[STAGE_ORDER.indexOf(order.stage) + 1];
  return { stage: next, heldFrom: null, holdReason: null };
}

export function putOnHold(order: StageState, reason: string): StageState {
  if (order.stage === "ON_HOLD") {
    throw new RuleError("This order is already on hold.");
  }
  if (order.stage === "DELIVERED") {
    throw new RuleError("A delivered order can't go on hold.");
  }
  const cleanReason = reason.trim();
  if (cleanReason === "") {
    throw new RuleError("Give a reason for the hold.");
  }
  return { stage: "ON_HOLD", heldFrom: order.stage, holdReason: cleanReason };
}

export function takeOffHold(order: StageState): StageState {
  if (order.stage !== "ON_HOLD") {
    throw new RuleError("This order is not on hold.");
  }
  if (order.heldFrom === null) {
    throw new RuleError("We don't know which stage this order was held from.");
  }
  return { stage: order.heldFrom, heldFrom: null, holdReason: null };
}
