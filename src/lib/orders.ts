import type { Order, Stage } from "../generated/prisma/client";
import { now, TODAY } from "./config";
import { prisma } from "./db";
import { getDueDate, getUrgency } from "./due-dates";
import { moveToNextStage, putOnHold, RuleError, takeOffHold } from "./stage-rules";

function addDueDate(order: Order) {
  return {
    ...order,
    dueDate: getDueDate(order),
    urgency: getUrgency(order, TODAY),
  };
}

export type OrderWithDueDate = ReturnType<typeof addDueDate>;

// The earliest due date first, with delivered orders at the end.
export async function listOrders(): Promise<OrderWithDueDate[]> {
  const orders = await prisma.order.findMany({ orderBy: { reference: "asc" } });
  const isDone = (order: Order) => Number(order.stage === "DELIVERED");
  return orders
    .map(addDueDate)
    .sort((a, b) => isDone(a) - isDone(b) || a.dueDate.localeCompare(b.dueDate));
}

// Same customer, same service, same day: probably entered twice. We only
// point it out, because a person has to decide.
export function findPossibleDuplicates(order: Order, orders: Order[]): string[] {
  return orders
    .filter(
      (other) =>
        other.reference !== order.reference &&
        other.email === order.email &&
        other.service === order.service &&
        other.receivedOn === order.receivedOn,
    )
    .map((other) => other.reference);
}

export async function getOrderWithHistory(reference: string) {
  const order = await prisma.order.findUnique({
    where: { reference },
    include: { history: { orderBy: { id: "desc" } } },
  });
  return order && { ...addDueDate(order), history: order.history };
}

export type Change = {
  action: "next" | "hold" | "release";
  // The stage the person saw on their screen when they clicked.
  fromStage: Stage;
  changedBy: string;
  reason: string;
};

export class NotFoundError extends Error {}

function applyChange(order: Order, change: Change) {
  switch (change.action) {
    case "next":
      return moveToNextStage(order);
    case "hold":
      return putOnHold(order, change.reason);
    case "release":
      return takeOffHold(order);
  }
}

// The only place where an order changes. The order and its history row are
// saved in one transaction, so we never get one without the other.
export async function changeOrder(reference: string, change: Change) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { reference } });
    if (!order) throw new NotFoundError("Order not found.");

    // Without this check, two people clicking "next" at the same moment
    // would move the order two stages.
    if (order.stage !== change.fromStage) {
      throw new RuleError("This order has changed since you opened it. Reload the page.");
    }

    const after = applyChange(order, change);

    await tx.historyEvent.create({
      data: {
        orderRef: reference,
        changedBy: change.changedBy,
        fromStage: order.stage,
        toStage: after.stage,
        reason: after.holdReason,
        changedAt: now(),
      },
    });
    return tx.order.update({
      where: { reference },
      data: { ...after, stageSince: TODAY },
    });
  });
}
