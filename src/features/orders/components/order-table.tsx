"use client";

import { useMemo } from "react";
import { Eye } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { OverdueBadge, RushBadge } from "@/components/shared/order-flags";
import { ServiceIcon } from "@/components/shared/service-icon";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { TableActionLink } from "@/components/shared/table-action";
import { formatDate, formatDateKey } from "@/lib/format";
import type { Order } from "@/types/order";

import { isOverdue } from "../due-date";
import { getPatientName } from "../filter-orders";
import { getProductSummary } from "./order-card";

const column = createColumns<Order>();

function buildColumns(showPatient: boolean, today: Date) {
  return column.columns([
    column.accessor(getProductSummary, {
      id: "product",
      header: "PRODUCT",
      cell: ({ row, getValue }) => {
        const first = row.original.serviceDetails.at(0);
        return (
          <div className="ml-2.5 flex items-center gap-2">
            {first && <ServiceIcon service={first.serviceName} />}
            {getValue()}
          </div>
        );
      },
    }),
    column.accessor("orderId", { header: "ORDER ID" }),
    ...(showPatient
      ? [column.accessor(getPatientName, { id: "customer", header: "CUSTOMER" })]
      : []),
    column.accessor("createdAt", {
      header: "ORDER DATE",
      cell: ({ getValue }) => formatDate(getValue()),
    }),
    column.accessor("dueDate", {
      header: "DUE DATE",
      cell: ({ row, getValue }) => (
        <span className="flex flex-wrap items-center gap-1.5">
          {formatDateKey(getValue())}
          {row.original.priority === "rush" && <RushBadge />}
          {isOverdue(row.original, today) && <OverdueBadge />}
        </span>
      ),
    }),
    column.accessor("status", {
      header: "STATUS",
      cell: ({ getValue }) => <OrderStatusBadge status={getValue()} />,
    }),
    column.display({
      id: "action",
      header: "Action",
      cell: ({ row }) => (
        <TableActionLink label="Details" href={`/order/${row.original.orderId}`}>
          <Eye />
        </TableActionLink>
      ),
    }),
  ]);
}

interface OrderTableProps {
  orders: Order[];
  showPatient: boolean;
  today: Date;
}

export function OrderTable({ orders, showPatient, today }: OrderTableProps) {
  const columns = useMemo(() => buildColumns(showPatient, today), [showPatient, today]);

  return (
    <DataTable
      label="Orders"
      columns={columns}
      data={orders}
      emptyMessage="No orders found."
      getRowHref={(order) => `/order/${order.orderId}`}
    />
  );
}
