import Link from "next/link";
import { connection } from "next/server";
import { UrgencyBadge } from "@/components/badge";
import { formatDay, SERVICE_LABELS, STAGE_LABELS } from "@/lib/labels";
import { findPossibleDuplicates, listOrders } from "@/lib/orders";

const URGENCY_FILTERS = [
  { value: "", label: "All" },
  { value: "LATE", label: "Late" },
  { value: "AT_RISK", label: "At risk" },
];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; urgency?: string }>;
}) {
  await connection(); // always read fresh data, never a page saved at build time
  const { stage = "", urgency = "" } = await searchParams;

  const allOrders = await listOrders();
  const inStage = allOrders.filter((order) => !stage || order.stage === stage);
  const orders = inStage.filter((order) => !urgency || order.urgency === urgency);

  return (
    <>
      <h1>Orders</h1>

      {/* The filters live in the URL, so a filtered view can be shared. */}
      <div className="filters">
        <div className="filter-buttons">
          {URGENCY_FILTERS.map(({ value, label }) => (
            <Link
              key={value}
              className="button button-secondary"
              href={`/?${new URLSearchParams({ stage, urgency: value })}`}
              aria-current={urgency === value ? "true" : undefined}
            >
              {label} ({inStage.filter((order) => !value || order.urgency === value).length})
            </Link>
          ))}
        </div>

        <form key={stage}>
          <input type="hidden" name="urgency" value={urgency} />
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
          <button type="submit">Filter</button>
        </form>
      </div>

      {orders.length === 0 ? (
        <p className="panel">
          No orders match these filters. <Link href="/">Show all orders</Link>
        </p>
      ) : (
        <div className="panel table-scroll">
          <table className="order-table">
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
                    <td data-label="Due">{formatDay(order.dueDate)}</td>
                    <td>
                      <UrgencyBadge urgency={order.urgency} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
