import { beforeEach, expect, test } from "vitest";
import { POST } from "../src/app/api/track/route";
import { loadSampleOrders } from "../scripts/load-sample-orders";

beforeEach(loadSampleOrders);

async function track(reference: string, email: string) {
  const request = new Request("http://test", {
    method: "POST",
    body: JSON.stringify({ reference, email }),
  });
  const response = await POST(request);
  return { status: response.status, body: await response.json() };
}

test("finds an order even with messy capitals and spaces", async () => {
  const result = await track(" pt-1003 ", "MEI.TANAKA@example.com ");
  expect(result.status).toBe(200);
  expect(result.body.headline).toBe("We have your order");
  expect(result.body.timing).toContain("12 Jan 2027");
});

test("a wrong email and a wrong reference give the same answer", async () => {
  const wrongEmail = await track("PT-1001", "someone@example.com");
  const wrongReference = await track("PT-9999", "asha.menon@example.com");
  expect(wrongEmail.status).toBe(404);
  expect(wrongEmail).toEqual(wrongReference);
});

test("an order on hold does not show the internal reason", async () => {
  const { body } = await track("PT-1004", "lucas.pereira@example.com");
  expect(Object.keys(body).sort()).toEqual([
    "headline",
    "nextStep",
    "paused",
    "reference",
    "service",
    "step",
    "timing",
  ]);
  expect(JSON.stringify(body)).not.toContain("Passport");
});

test("a late order says sorry and doesn't promise a date in the past", async () => {
  const { body } = await track("PT-1001", "asha.menon@example.com");
  expect(body.timing).toBe("This is taking longer than we planned. We're sorry for the delay.");
});
