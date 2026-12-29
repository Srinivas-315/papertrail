import Link from "next/link";
import { connection } from "next/server";
import { UrgencyBadge } from "@/components/badge";
import { TODAY } from "@/lib/config";
import { SERVICE_LABELS, STAGE_LABELS } from "@/lib/labels";
import { listOrders } from "@/lib/orders";
import { pickOrders } from "@/lib/pick-orders";

const ORDERS_PER_DAY = 10;

export default async function TodayPage() {
  await connection();
  const { picked, canWait } = pickOrders(await listOrders(), TODAY, ORDERS_PER_DAY);

  return (
    <>
      <h1>Work on these first</h1>
      <p className="muted">
        Orders with the least time left for the steps they still need, most urgent first.
      </p>

      <div className="panel table-scroll">
        <table className="pick-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Order</th>
              <th>Customer</th>
              <th>Service</th>
              <th>Stage</th>
              <th>Why</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {picked.map(({ order, why }, index) => (
              <tr key={order.reference}>
                <td className="rank">{index + 1}</td>
                <td>
                  <strong>{order.reference}</strong>
                </td>
                <td>{order.customerName}</td>
                <td>{SERVICE_LABELS[order.service]}</td>
                <td>{STAGE_LABELS[order.stage]}</td>
                <td>
                  <UrgencyBadge urgency={order.urgency} />
                  <div className="muted">{why}</div>
                </td>
                <td>
                  <Link
                    className="button button-secondary"
                    href={`/orders/${order.reference}`}
                    aria-label={`Open ${order.reference}`}
                  >
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="muted">
        {canWait.length === 0
          ? "No other open orders."
          : `Can wait: ${canWait.map(({ order }) => order.reference).join(", ")}`}
      </p>
    </>
  );
}
