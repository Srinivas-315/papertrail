import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { UrgencyBadge } from "@/components/badge";
import { OrderActions } from "@/components/order-actions";
import { StageProgress } from "@/components/stage-progress";
import { formatDay, SERVICE_LABELS, STAGE_LABELS } from "@/lib/labels";
import { getOrderWithHistory } from "@/lib/orders";
import { getStep } from "@/lib/stage-rules";

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default async function OrderPage({ params }: { params: Promise<{ reference: string }> }) {
  await connection();
  const { reference } = await params;
  const order = await getOrderWithHistory(reference);
  if (!order) notFound();

  return (
    <>
      <Link className="button button-secondary" href="/">
        Back to orders
      </Link>
      <h1 className="order-title">
        {order.reference} <UrgencyBadge urgency={order.urgency} />
      </h1>

      <StageProgress step={getStep(order)} paused={order.stage === "ON_HOLD"} />

      <div className="columns">
        <section className="panel">
          <h2>Details</h2>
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
        </section>

        <section className="panel">
          <h2>Change this order</h2>
          <OrderActions reference={order.reference} stage={order.stage} heldFrom={order.heldFrom} />
        </section>
      </div>

      <h2>History</h2>
      {order.history.length === 0 ? (
        <p className="muted">No changes made in this app yet.</p>
      ) : (
        <ul className="history">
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
