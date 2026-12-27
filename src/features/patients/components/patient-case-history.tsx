"use client";

import Link from "next/link";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { formatDate, formatDateKey } from "@/lib/format";
import type { Order } from "@/types/order";

/** The distinct products of an order, in the order they were added. */
function summarizeServices(order: Order): string {
  return [...new Set(order.serviceDetails.map((detail) => detail.productName))].join(", ");
}

const column = createColumns<Order>();

const columns = column.columns([
  column.accessor("orderId", {
    header: "Order No.",
    cell: ({ getValue }) => (
      <Link
        href={`/order/${getValue()}`}
        className="font-medium text-action-hover underline-offset-2 hover:underline"
      >
        #{getValue()}
      </Link>
    ),
  }),
  column.accessor("createdAt", {
    header: "Created",
    cell: ({ getValue }) => formatDate(getValue()),
  }),
  column.accessor("dueDate", {
    header: "Due date",
    cell: ({ getValue }) => {
      const dueDate = getValue();
      return dueDate ? formatDateKey(dueDate) : "—";
    },
  }),
  column.accessor(summarizeServices, { id: "services", header: "Services" }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => <OrderStatusBadge status={getValue()} />,
  }),
]);

/** "Case history": every order placed for a patient, newest first. */
export function PatientCaseHistory({ orders }: { orders: Order[] }) {
  return (
    <section aria-labelledby="case-history-title">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="case-history-title" className="text-lg font-semibold text-ink">
          Case history
        </h2>
        {orders.length > 0 && (
          <p className="text-sm text-label">
            {orders.length} {orders.length === 1 ? "order" : "orders"}, newest first
          </p>
        )}
      </div>
      {orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Orders placed for this patient will be listed here."
        />
      ) : (
        <DataTable
          label="Case history"
          columns={columns}
          data={orders}
          getRowHref={(order) => `/order/${order.orderId}`}
        />
      )}
    </section>
  );
}
