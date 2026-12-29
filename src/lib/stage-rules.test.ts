import { describe, expect, test } from "vitest";
import type { Stage } from "../generated/prisma/client";
import { moveToNextStage, putOnHold, RuleError, takeOffHold } from "./stage-rules";

const at = (stage: Stage) => ({ stage, heldFrom: null, holdReason: null });
const held = { stage: "ON_HOLD", heldFrom: "SUBMITTED", holdReason: "Missing form" } as const;

describe("moveToNextStage", () => {
  test.each([
    ["RECEIVED", "DOCS_CHECKED"],
    ["DOCS_CHECKED", "SUBMITTED"],
    ["SUBMITTED", "ISSUED"],
    ["ISSUED", "DELIVERED"],
  ] as const)("%s moves to %s", (from, to) => {
    expect(moveToNextStage(at(from)).stage).toBe(to);
  });

  test("a delivered order can't move", () => {
    expect(() => moveToNextStage(at("DELIVERED"))).toThrow(RuleError);
  });

  test("an order on hold can't move", () => {
    expect(() => moveToNextStage(held)).toThrow(RuleError);
  });
});

describe("putOnHold", () => {
  test.each(["RECEIVED", "DOCS_CHECKED", "SUBMITTED", "ISSUED"] as const)(
    "%s can go on hold and remembers its stage",
    (stage) => {
      expect(putOnHold(at(stage), " Passport unreadable ")).toEqual({
        stage: "ON_HOLD",
        heldFrom: stage,
        holdReason: "Passport unreadable",
      });
    },
  );

  test("a delivered order can't go on hold", () => {
    expect(() => putOnHold(at("DELIVERED"), "Reason")).toThrow(RuleError);
  });

  test("an order already on hold can't be held again", () => {
    expect(() => putOnHold(held, "Reason")).toThrow(RuleError);
  });

  test.each(["", "   "])("a blank reason is rejected (%j)", (reason) => {
    expect(() => putOnHold(at("RECEIVED"), reason)).toThrow(RuleError);
  });
});

describe("takeOffHold", () => {
  test("returns to the stage it left and clears the hold", () => {
    expect(takeOffHold(held)).toEqual(at("SUBMITTED"));
  });

  test("an order that isn't on hold is rejected", () => {
    expect(() => takeOffHold(at("SUBMITTED"))).toThrow(RuleError);
  });

  test("an order with no saved stage is rejected", () => {
    expect(() => takeOffHold(at("ON_HOLD"))).toThrow(RuleError);
  });
});
