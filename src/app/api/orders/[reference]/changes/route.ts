import { changeOrder, NotFoundError, type Change } from "@/lib/orders";
import { RuleError } from "@/lib/stage-rules";

const ACTIONS = ["next", "hold", "release"];

// Anyone can call this address with any data, so nothing in the body is trusted.
function readChange(body: unknown): Change | string {
  if (typeof body !== "object" || body === null) return "Send a JSON object.";
  const { action, fromStage, changedBy, reason = "" } = body as Record<string, unknown>;

  if (typeof action !== "string" || !ACTIONS.includes(action)) {
    return "action must be next, hold or release.";
  }
  if (typeof fromStage !== "string") return "fromStage is required.";
  if (typeof changedBy !== "string" || changedBy.trim() === "") return "Enter your name.";
  if (typeof reason !== "string") return "reason must be text.";

  return { action, fromStage, changedBy: changedBy.trim(), reason } as Change;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  const { reference } = await params;
  const change = readChange(await request.json().catch(() => null));
  if (typeof change === "string") {
    return Response.json({ error: change }, { status: 400 });
  }

  try {
    return Response.json(await changeOrder(reference, change));
  } catch (error) {
    if (error instanceof NotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof RuleError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
