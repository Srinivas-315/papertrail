import { TODAY } from "@/lib/config";
import { findCustomerOrder, toCustomerStatus } from "@/lib/customer-status";

// POST, not GET, so the customer's email never ends up in a URL or a log.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const { reference, email } = (body ?? {}) as Record<string, unknown>;
  if (typeof reference !== "string" || typeof email !== "string") {
    return Response.json({ error: "Enter your order reference and email." }, { status: 400 });
  }

  const order = await findCustomerOrder(reference, email);
  if (!order) {
    return Response.json(
      { error: "We couldn't find an order with that reference and email. Check both and try again." },
      { status: 404 },
    );
  }
  return Response.json(toCustomerStatus(order, TODAY));
}
