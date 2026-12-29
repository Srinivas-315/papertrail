import orders from "../data/orders.json";
import type { Service, Stage } from "../src/generated/prisma/client";
import { prisma } from "../src/lib/db";

// Clears the database and loads data/orders.json again.
export async function loadSampleOrders() {
  const rows = orders.map((order) => ({
    ...order,
    // One sample email has capitals and a trailing space. Storing a clean
    // version means the customer can still find their order.
    email: order.email.trim().toLowerCase(),
    service: order.service as Service,
    stage: order.stage as Stage,
    heldFrom: order.heldFrom as Stage | null,
  }));

  await prisma.$transaction([
    prisma.historyEvent.deleteMany(),
    prisma.order.deleteMany(),
    prisma.order.createMany({ data: rows }),
  ]);
}
