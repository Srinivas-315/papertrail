import { expect, test } from "vitest";
import orders from "../../data/orders.json";
import type { Service, Stage } from "../generated/prisma/client";
import { workingDaysUntil } from "./due-dates";
import { pickOrders } from "./pick-orders";

const TODAY = "2027-01-11";

const order = (changes: object) => ({
  reference: "PT-1",
  service: "FINGERPRINT" as Service,
  receivedOn: "2027-01-08", // due Wednesday 13 January
  neededBy: null as string | null,
  stage: "RECEIVED" as Stage,
  heldFrom: null as Stage | null,
  ...changes,
});

const pickedReferences = (list: ReturnType<typeof order>[], limit = 10) =>
  pickOrders(list, TODAY, limit).picked.map((pick) => pick.order.reference);

test.each([
  ["2027-01-11", 0],
  ["2027-01-13", 2],
  ["2027-01-18", 5], // skips a weekend
  ["2027-01-08", -1], // last Friday is one working day ago
  ["2027-01-07", -2],
])("workingDaysUntil %s is %i", (day, expected) => {
  expect(workingDaysUntil(day, TODAY)).toBe(expected);
});

test("with the same deadline, the order with more steps left comes first", () => {
  const list = [
    order({ reference: "NEARLY-DONE", stage: "ISSUED" }),
    order({ reference: "JUST-STARTED", stage: "RECEIVED" }),
  ];
  expect(pickedReferences(list)).toEqual(["JUST-STARTED", "NEARLY-DONE"]);
});

test("a customer who needs it before our due date moves up", () => {
  const list = [
    order({ reference: "NORMAL" }),
    order({ reference: "NEEDS-IT-SOON", neededBy: "2027-01-12" }),
  ];
  expect(pickedReferences(list)).toEqual(["NEEDS-IT-SOON", "NORMAL"]);
});

test("a customer who can wait does not move an order down", () => {
  const [pick] = pickOrders([order({ neededBy: "2027-02-26" })], TODAY, 10).picked;
  expect(pick.deadline).toBe("2027-01-13");
});

test("delivered orders are left out and the limit is respected", () => {
  const list = [
    order({ reference: "DONE", stage: "DELIVERED" }),
    order({ reference: "A" }),
    order({ reference: "B" }),
  ];
  expect(pickedReferences(list, 1)).toEqual(["A"]);
});

test("the sample orders are ranked as we worked out by hand", () => {
  const { picked, canWait } = pickOrders(orders as ReturnType<typeof order>[], TODAY, 10);
  expect(picked.map((pick) => `${pick.order.reference} ${pick.spareDays}`)).toEqual([
    "PT-1009 -6",
    "PT-1001 -4",
    "PT-1012 -4",
    "PT-1002 -3",
    "PT-1003 -3",
    "PT-1007 -3",
    "PT-1008 -3",
    "PT-1010 -2",
    "PT-1011 -1",
    "PT-1004 1",
  ]);
  expect(canWait.map((pick) => pick.order.reference)).toEqual(["PT-1006"]);
});
