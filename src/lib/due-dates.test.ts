import { describe, expect, test } from "vitest";
import orders from "../../data/orders.json";
import type { Service, Stage } from "../generated/prisma/client";
import { getDueDate, getUrgency } from "./due-dates";

const TODAY = "2027-01-11"; // a Monday

describe("getDueDate", () => {
  test("day 1 is the working day after the order is received", () => {
    // Received Tuesday, so Wed, Thu, Fri.
    expect(getDueDate({ service: "FINGERPRINT", receivedOn: "2027-01-05" })).toBe("2027-01-08");
  });

  test("skips weekends", () => {
    // Received Friday, so Mon, Tue, Wed.
    expect(getDueDate({ service: "FINGERPRINT", receivedOn: "2027-01-08" })).toBe("2027-01-13");
  });

  test("an order received on a Saturday starts counting on Monday", () => {
    expect(getDueDate({ service: "POLICE_CERT", receivedOn: "2027-01-02" })).toBe("2027-01-15");
  });
});

describe("getUrgency", () => {
  // Fingerprint orders are due 3 working days after they are received.
  const urgency = (receivedOn: string, stage: Stage = "RECEIVED") =>
    getUrgency({ service: "FINGERPRINT", receivedOn, stage }, TODAY);

  test("due on the last working day before today is late", () => {
    expect(urgency("2027-01-05")).toBe("LATE");
  });

  test("due today is at risk, not late", () => {
    expect(urgency("2027-01-06")).toBe("AT_RISK");
  });

  test("due in 2 working days is at risk", () => {
    expect(urgency("2027-01-08")).toBe("AT_RISK");
  });

  test("due in 3 working days is on track", () => {
    expect(urgency("2027-01-11")).toBe("ON_TRACK");
  });

  test("at risk also skips weekends", () => {
    // On Friday 8 January, an order due Tuesday 12 is 2 working days away.
    const order = { service: "FINGERPRINT", receivedOn: "2027-01-07", stage: "RECEIVED" } as const;
    expect(getUrgency(order, "2027-01-08")).toBe("AT_RISK");
  });

  test("a delivered order is never late", () => {
    expect(urgency("2026-12-01", "DELIVERED")).toBe("DELIVERED");
  });

  test("an order on hold can still be late", () => {
    expect(urgency("2026-12-01", "ON_HOLD")).toBe("LATE");
  });
});

test("the sample orders give the results we worked out by hand", () => {
  const results = Object.fromEntries(
    orders.map((order) => {
      const service = order.service as Service;
      const stage = order.stage as Stage;
      const { receivedOn } = order;
      return [
        order.reference,
        `${getDueDate({ service, receivedOn })} ${getUrgency({ service, receivedOn, stage }, TODAY)}`,
      ];
    }),
  );

  expect(results).toEqual({
    "PT-1001": "2027-01-07 LATE",
    "PT-1002": "2027-01-11 AT_RISK",
    "PT-1003": "2027-01-12 AT_RISK",
    "PT-1004": "2027-01-18 ON_TRACK",
    "PT-1005": "2026-12-30 DELIVERED",
    "PT-1006": "2027-01-15 ON_TRACK",
    "PT-1007": "2027-01-13 AT_RISK",
    "PT-1008": "2027-01-13 AT_RISK",
    "PT-1009": "2027-01-06 LATE",
    "PT-1010": "2027-01-08 LATE",
    "PT-1011": "2027-01-22 ON_TRACK",
    "PT-1012": "2027-01-08 LATE",
  });
});
