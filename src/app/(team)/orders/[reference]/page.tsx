import { notFound } from "next/navigation";
import { connection } from "next/server";
import { UrgencyBadge } from "@/components/badge";
import { OrderActions } from "@/components/order-actions";
import { formatDay, SERVICE_LABELS, STAGE_LABELS } from "@/lib/labels";
import { getOrderWithHistory } from "@/lib/orders";

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default async function OrderPage({ params }: { params: Promise<{ reference: string }> }) {
  await connection();
  const { reference } = await params;
  const order = await getOrderWithHistory(reference);
  if (!order) notFound();

  return (
    <>
      <h1>
        {order.reference} <UrgencyBadge urgency={order.urgency} />
      </h1>

      <dl>
        <dt>Customer</dt>
        <dd>
          {order.customerName} ({order.email})
        </dd>
        <dt>Service</dt>
        <dd>{SERVICE_LABELS[order.service]}</dd>
        <dt>Stage</dt>
        <dd>
          {STAGE_LABELS[order.stage]} since {formatDay(order.stageSince)}
        </dd>
        {order.stage === "ON_HOLD" && (
          <>
            <dt>Hold reason</dt>
            <dd>{order.holdReason ?? "No reason recorded"}</dd>
          </>
        )}
        <dt>Received</dt>
        <dd>{formatDay(order.receivedOn)}</dd>
        <dt>Due</dt>
        <dd>{formatDay(order.dueDate)}</dd>
        <dt>Customer needs it by</dt>
        <dd>{order.neededBy ? formatDay(order.neededBy) : "Not given"}</dd>
      </dl>

      <h2>Change this order</h2>
      <OrderActions reference={order.reference} stage={order.stage} heldFrom={order.heldFrom} />

      <h2>History</h2>
      {order.history.length === 0 ? (
        <p className="muted">No changes made in this app yet.</p>
      ) : (
        <ul>
          {order.history.map((event) => (
            <li key={event.id}>
              {STAGE_LABELS[event.fromStage]} to {STAGE_LABELS[event.toStage]}
              {event.reason && `: ${event.reason}`}
              <div className="muted">
                {event.changedBy}, {timeFormat.format(event.changedAt)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
