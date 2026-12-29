import { prisma } from "../src/lib/db";
import { loadSampleOrders } from "./load-sample-orders";

async function main() {
  await loadSampleOrders();
  console.log(`Loaded ${await prisma.order.count()} orders.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
