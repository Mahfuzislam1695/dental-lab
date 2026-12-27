"use client";

import { FileText } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/states";
import { TableActionLink } from "@/components/shared/table-action";
import { formatDate, formatMoney } from "@/lib/format";
import type { Invoice } from "@/types/billing";

import { usePlansQuery } from "../queries";

/** A subscription invoice, with the lab it was issued to where the reader is the platform. */
export type InvoiceRow = Invoice & { labName?: string };

const column = createColumns<InvoiceRow>();

interface InvoiceTableProps {
  invoices: InvoiceRow[];
  /** Adds the "Lab" column, for the platform admin's list over all labs. */
  showLab?: boolean;
}

/** The charges made for subscriptions, newest first, each with its printable receipt. */
export function InvoiceTable({ invoices, showLab = false }: InvoiceTableProps) {
  const { data: plans = [] } = usePlansQuery();
  const planName = (invoice: Invoice): string =>
    plans.find((plan) => plan.id === invoice.planId)?.name ?? invoice.planId;

  if (invoices.length === 0) {
    return (
      <EmptyState
        title="No invoices yet"
        description="An invoice appears here each time a lab pays for a plan."
      />
    );
  }

  const columns = column.columns([
    column.accessor("invoiceNo", {
      header: "Invoice no.",
      cell: ({ getValue }) => `#${getValue()}`,
    }),
    column.accessor("createdAt", {
      header: "Date",
      cell: ({ getValue }) => formatDate(getValue()),
    }),
    ...(showLab
      ? [column.accessor((invoice) => invoice.labName ?? "", { id: "lab", header: "Lab" })]
      : []),
    column.accessor(planName, { id: "plan", header: "Plan" }),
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
    column.display({
      id: "action",
      header: "Receipt",
      cell: ({ row }) => (
        <TableActionLink
          label={`Open invoice #${row.original.invoiceNo}`}
          href={`/billing/invoice/${row.original.invoiceNo}`}
        >
          <FileText />
        </TableActionLink>
      ),
    }),
  ]);

  return <DataTable label="Invoices" columns={columns} data={invoices} />;
}
