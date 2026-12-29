// Loads data/orders.json into the database. Safe to run again: it starts clean.
import orders from "../data/orders.json";
import type { Service, Stage } from "../src/generated/prisma/client";
import { prisma } from "../src/lib/db";

async function main() {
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

  console.log(`Loaded ${await prisma.order.count()} orders.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
