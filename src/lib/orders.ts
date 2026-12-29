import type { Order } from "../generated/prisma/client";
import { TODAY } from "./config";
import { prisma } from "./db";
import { getDueDate, getUrgency } from "./due-dates";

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
