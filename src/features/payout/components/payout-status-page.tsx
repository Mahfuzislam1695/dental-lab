"use client";

import Link from "next/link";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { useOrdersQuery } from "@/features/orders/queries";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/order";

import { getCompletedAt } from "../payout";

const column = createColumns<Order>();

const columns = column.columns([
  column.accessor("orderId", {
    header: "Order",
    cell: ({ getValue }) => (
      <Link
        href={`/order/${getValue()}`}
        className="font-medium text-brand-solid-fg underline-offset-2 hover:underline"
      >
        #{getValue()}
      </Link>
    ),
  }),
  column.accessor(getCompletedAt, {
    id: "completedAt",
    header: "Completed",
    cell: ({ getValue }) => formatDate(getValue()),
  }),
  column.accessor((order) => (order.remakeOf === null ? "Order" : "Free remake"), {
    id: "kind",
    header: "Kind",
  }),
  column.accessor((order) => order.payout.status, {
    id: "payout",
    header: "Payout",
    cell: ({ getValue }) => {
      const paid = getValue() === "paid";
      return (
        <span
          className={cn(
            "inline-flex h-6 items-center rounded-2xl px-2 text-sm whitespace-nowrap",
            paid ? "bg-active-bg text-active" : "bg-inactive-bg text-inactive"
          )}
        >
          {paid ? "Paid" : "Awaiting payout"}
        </span>
      );
    },
  }),
  column.accessor((order) => order.payout.paidAt ?? "", {
    id: "paidAt",
    header: "Paid on",
    cell: ({ getValue }) => (getValue() ? formatDate(getValue()) : "–"),
  }),
]);

/** One headline count of the page. */
function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-rule bg-tile p-4 text-left">
      <dt className="text-sm text-label">{label}</dt>
      <dd className="mt-1 text-2xl font-bold text-ink">{value}</dd>
    </div>
  );
}

/**
 * "Payout Status": the service lab's completed orders and whether the platform
 * has paid them out. Amounts are settled outside the app and not shown here.
 */
export function PayoutStatusPage() {
  const { data: orders, isPending, isError } = useOrdersQuery();
  const completed = (orders ?? [])
    .filter((order) => order.status === "COMPLETED")
    .sort((a, b) => getCompletedAt(b).localeCompare(getCompletedAt(a)));
  const paid = completed.filter((order) => order.payout.status === "paid").length;

  return (
    <PageCard>
      <PageHeading title="Payout status" />
      <p className="mb-4 text-left text-sm text-label">
        Your completed orders and whether the platform has paid them out. Amounts follow your
        agreement with the platform and are not shown here.
      </p>
      {isPending ? (
        <LoadingState label="Loading payout status" />
      ) : isError ? (
        <ErrorState />
      ) : (
        <>
          <dl className="mb-6 grid gap-4 sm:grid-cols-3">
            <Count label="Completed orders" value={completed.length} />
            <Count label="Awaiting payout" value={completed.length - paid} />
            <Count label="Paid" value={paid} />
          </dl>
          <DataTable
            label="Payout status"
            columns={columns}
            data={completed}
            emptyMessage="No completed orders yet."
          />
        </>
      )}
    </PageCard>
  );
}
