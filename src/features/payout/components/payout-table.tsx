"use client";

import { useMemo } from "react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Order, PayoutStatus } from "@/types/order";

import { getCompletedAt } from "../payout";

const column = createColumns<Order>();

interface PayoutTableProps {
  orders: Order[];
  currency: string;
  getLabName: (labId: string) => string;
  /** `orderId` of the order whose payout status is being saved. */
  pendingOrderId: number | undefined;
  onSetStatus: (orderId: number, status: PayoutStatus) => void;
}

/** The completed orders of the report, each with its payout status. */
export function PayoutTable({
  orders,
  currency,
  getLabName,
  pendingOrderId,
  onSetStatus,
}: PayoutTableProps) {
  const columns = useMemo(
    () =>
      column.columns([
        column.accessor("orderId", { header: "ORDER ID" }),
        column.accessor((order) => getLabName(order.serviceId), {
          id: "serviceLab",
          header: "SERVICE LAB",
        }),
        column.accessor(getCompletedAt, {
          id: "completedAt",
          header: "COMPLETE DATE",
          cell: ({ getValue }) => formatDate(getValue()),
        }),
        column.accessor((order) => order.paymentInfo.amount, {
          id: "amount",
          header: "AMOUNT",
          cell: ({ getValue }) => formatMoney(getValue(), currency),
        }),
        column.accessor((order) => order.payout.status, {
          id: "payout",
          header: "PAYOUT",
          cell: ({ row }) => {
            const { status, paidAt } = row.original.payout;
            const paid = status === "paid";
            return (
              <span
                className={cn(
                  "inline-flex h-6 items-center rounded-2xl px-2 text-sm whitespace-nowrap",
                  paid ? "bg-active-bg text-active" : "bg-inactive-bg text-inactive"
                )}
              >
                {paid && paidAt ? `Paid ${formatDate(paidAt)}` : "Unpaid"}
              </span>
            );
          },
        }),
        column.display({
          id: "action",
          header: "Action",
          cell: ({ row }) => {
            const { orderId, payout } = row.original;
            const next: PayoutStatus = payout.status === "paid" ? "unpaid" : "paid";
            return (
              <Button
                variant="outline"
                size="sm"
                disabled={pendingOrderId === orderId}
                onClick={() => onSetStatus(orderId, next)}
              >
                {next === "paid" ? "Mark paid" : "Mark unpaid"}
                <span className="sr-only"> order {orderId}</span>
              </Button>
            );
          },
        }),
      ]),
    [currency, getLabName, pendingOrderId, onSetStatus]
  );

  return (
    <DataTable
      label="Completed orders"
      columns={columns}
      data={orders}
      emptyMessage="No completed orders found."
    />
  );
}
