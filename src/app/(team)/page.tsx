import Link from "next/link";
import { connection } from "next/server";
import { UrgencyBadge } from "@/components/badge";
import { formatDay, SERVICE_LABELS, STAGE_LABELS } from "@/lib/labels";
import { findPossibleDuplicates, listOrders } from "@/lib/orders";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; urgency?: string }>;
}) {
  await connection(); // always read fresh data, never a page saved at build time
  const { stage = "", urgency = "" } = await searchParams;

  const allOrders = await listOrders();
  const orders = allOrders.filter(
    (order) => (!stage || order.stage === stage) && (!urgency || order.urgency === urgency),
  );

  return (
    <>
      <h1>Orders</h1>

      {/* A plain form: the filters go into the URL, so a view can be shared. */}
      <form className="filters" key={`${stage}-${urgency}`}>
        <label>
          Stage
          <select name="stage" defaultValue={stage}>
            <option value="">All stages</option>
            {Object.entries(STAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Late or at risk
          <select name="urgency" defaultValue={urgency}>
            <option value="">All orders</option>
            <option value="LATE">Late</option>
            <option value="AT_RISK">At risk</option>
          </select>
        </label>
        <button type="submit">Filter</button>
        {/* A normal link: it reloads the page, which also resets the form. */}
        {(stage || urgency) && <a href="?">Clear</a>}
      </form>

      <p className="muted">
        Showing {orders.length} of {allOrders.length} orders
      </p>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Service</th>
              <th>Stage</th>
              <th>Due date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const duplicates = findPossibleDuplicates(order, allOrders);
              return (
                <tr key={order.reference}>
                  <td>
                    <Link href={`/orders/${order.reference}`}>{order.reference}</Link>
                  </td>
                  <td>
                    {order.customerName}
                    {duplicates.length > 0 && (
                      <div className="muted">Possible duplicate of {duplicates.join(", ")}</div>
                    )}
                  </td>
                  <td>{SERVICE_LABELS[order.service]}</td>
                  <td>
                    {STAGE_LABELS[order.stage]}
                    {order.stage === "ON_HOLD" && (
                      <div className="muted">{order.holdReason ?? "No reason recorded"}</div>
                    )}
                  </td>
                  <td>{formatDay(order.dueDate)}</td>
                  <td>
                    <UrgencyBadge urgency={order.urgency} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {orders.length === 0 && <p>No orders match these filters.</p>}
    </>
  );
}
