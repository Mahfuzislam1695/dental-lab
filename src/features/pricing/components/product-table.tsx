"use client";

import { useMemo } from "react";
import { Pencil } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { TableActionLink } from "@/components/shared/table-action";
import { formatMoney } from "@/lib/format";
import type { Product } from "@/types/product";

import { CATEGORY_LABELS, UNIT_LABELS } from "../labels";
import { ProductStatusBadge } from "./product-status-badge";

const column = createColumns<Product>();

function buildColumns(currency: string) {
  return column.columns([
    column.accessor("name", { header: "Service" }),
    column.accessor((product) => CATEGORY_LABELS[product.category], {
      id: "category",
      header: "Category",
    }),
    column.accessor((product) => UNIT_LABELS[product.unit], { id: "unit", header: "Unit" }),
    column.accessor("unitPrice", {
      header: "Price",
      cell: ({ getValue }) => formatMoney(getValue(), currency),
    }),
    column.accessor("turnaroundDays", {
      header: "Turnaround",
      cell: ({ getValue }) => `${getValue()} ${getValue() === 1 ? "day" : "days"}`,
    }),
    column.accessor("active", {
      header: "Status",
      cell: ({ getValue }) => <ProductStatusBadge active={getValue()} />,
    }),
    column.display({
      id: "action",
      header: "Action",
      cell: ({ row }) => (
        <TableActionLink label={`Edit ${row.original.name}`} href={`/price/${row.original._id}`}>
          <Pencil />
        </TableActionLink>
      ),
    }),
  ]);
}

interface ProductTableProps {
  products: Product[];
  /** Currency the prices are shown in. */
  currency: string;
}

/** The service catalogue as a sortable table. */
export function ProductTable({ products, currency }: ProductTableProps) {
  const columns = useMemo(() => buildColumns(currency), [currency]);

  return (
    <DataTable
      label="Services and prices"
      columns={columns}
      data={products}
      emptyMessage="No services found."
      getRowHref={(product) => `/price/${product._id}`}
    />
  );
}
