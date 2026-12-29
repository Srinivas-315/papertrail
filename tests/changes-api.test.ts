import { beforeEach, expect, test } from "vitest";
import { POST } from "../src/app/api/orders/[reference]/changes/route";
import { TODAY } from "../src/lib/config";
import { prisma } from "../src/lib/db";
import { loadSampleOrders } from "../scripts/load-sample-orders";

beforeEach(loadSampleOrders);

// Calls the server code directly, the way someone could without our pages.
function send(reference: string, body: unknown) {
  const request = new Request("http://test", { method: "POST", body: JSON.stringify(body) });
  return POST(request, { params: Promise.resolve({ reference }) });
}

const getOrder = (reference: string) =>
  prisma.order.findUniqueOrThrow({ where: { reference }, include: { history: true } });

test("a valid move is saved with its history", async () => {
  const response = await send("PT-1003", {
    action: "next",
    fromStage: "RECEIVED",
    changedBy: " Ravi ",
  });

  expect(response.status).toBe(200);
  const order = await getOrder("PT-1003");
  expect(order).toMatchObject({ stage: "DOCS_CHECKED", stageSince: TODAY });
  expect(order.history).toHaveLength(1);
  expect(order.history[0]).toMatchObject({
    fromStage: "RECEIVED",
    toStage: "DOCS_CHECKED",
    changedBy: "Ravi",
  });
});

test("hold and release return the order to the stage it left", async () => {
  const hold = { action: "hold", fromStage: "SUBMITTED", changedBy: "Ravi", reason: "Missing form" };
  expect((await send("PT-1001", hold)).status).toBe(200);
  expect(await getOrder("PT-1001")).toMatchObject({ stage: "ON_HOLD", holdReason: "Missing form" });

  const release = { action: "release", fromStage: "ON_HOLD", changedBy: "Ravi" };
  expect((await send("PT-1001", release)).status).toBe(200);

  const order = await getOrder("PT-1001");
  expect(order).toMatchObject({ stage: "SUBMITTED", heldFrom: null, holdReason: null });
  expect(order.history).toHaveLength(2);
});

test("two people clicking next at once move the order only one stage", async () => {
  const move = { action: "next", fromStage: "RECEIVED", changedBy: "Ravi" };
  const responses = await Promise.all([send("PT-1003", move), send("PT-1003", move)]);

  expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
  const order = await getOrder("PT-1003");
  expect(order.stage).toBe("DOCS_CHECKED");
  expect(order.history).toHaveLength(1);
});

test.each([
  ["moving a delivered order", "PT-1005", { action: "next", fromStage: "DELIVERED" }, 409],
  ["moving an order on hold", "PT-1004", { action: "next", fromStage: "ON_HOLD" }, 409],
  ["a hold without a reason", "PT-1001", { action: "hold", fromStage: "SUBMITTED" }, 409],
  ["a move from the wrong stage", "PT-1001", { action: "next", fromStage: "RECEIVED" }, 409],
  ["an unknown action", "PT-1001", { action: "deliver", fromStage: "SUBMITTED" }, 400],
  ["a missing name", "PT-1001", { action: "next", fromStage: "SUBMITTED", changedBy: " " }, 400],
])("rejects %s and changes nothing", async (_name, reference, body, status) => {
  const before = await getOrder(reference);
  const response = await send(reference, { changedBy: "Ravi", ...body });

  expect(response.status).toBe(status);
  expect(await getOrder(reference)).toEqual(before);
});

test("an unknown order gives 404", async () => {
  const body = { action: "next", fromStage: "RECEIVED", changedBy: "Ravi" };
  expect((await send("PT-9999", body)).status).toBe(404);
});
