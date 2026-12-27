"use client";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { getPlan } from "@/config/plans";
import { formatDate, formatMoney } from "@/lib/format";
import type { Invoice } from "@/types/billing";

const column = createColumns<Invoice>();

const columns = column.columns([
  column.accessor("invoiceNo", {
    header: "Invoice no.",
    cell: ({ getValue }) => `#${getValue()}`,
  }),
  column.accessor("createdAt", {
    header: "Date",
    cell: ({ getValue }) => formatDate(getValue()),
  }),
  column.accessor((invoice) => getPlan(invoice.planId).name, { id: "plan", header: "Plan" }),
  column.accessor("amount", {
    header: "Amount",
    cell: ({ row }) => formatMoney(row.original.amount, row.original.currency),
  }),
  column.accessor("last4", {
    header: "Card",
    cell: ({ getValue }) => (
      <>
        <span aria-hidden>•••• </span>
        <span className="sr-only">Card ending in </span>
        {getValue()}
      </>
    ),
  }),
]);

/** The charges made for the lab's subscription, newest first. */
export function InvoiceTable({ invoices }: { invoices: Invoice[] }) {
  if (invoices.length === 0) {
    return (
      <EmptyState
        title="No invoices yet"
        description="An invoice appears here each time the lab pays for a plan."
      />
    );
  }

  return <DataTable label="Invoices" columns={columns} data={invoices} />;
}
