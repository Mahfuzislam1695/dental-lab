"use client";

import { useMemo } from "react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { formatMoney } from "@/lib/format";
import type { Order } from "@/types/order";

import { groupByServiceLab, type LabPayout } from "../payout";

const column = createColumns<LabPayout>();

interface PayoutByLabProps {
  orders: Order[];
  currency: string;
  getLabName: (labId: string) => string;
}

/** What each service lab earned with the listed orders, and how much of it is still unpaid. */
export function PayoutByLab({ orders, currency, getLabName }: PayoutByLabProps) {
  const rows = useMemo(() => groupByServiceLab(orders), [orders]);
  const columns = useMemo(() => {
    const money = (cents: number) => formatMoney(cents, currency);
    return column.columns([
      column.accessor((lab) => getLabName(lab.labId), { id: "lab", header: "SERVICE LAB" }),
      column.accessor("orderCount", { header: "ORDERS" }),
      column.accessor("total", { header: "TOTAL", cell: ({ getValue }) => money(getValue()) }),
      column.accessor("paid", { header: "PAID OUT", cell: ({ getValue }) => money(getValue()) }),
      column.accessor("unpaid", { header: "UNPAID", cell: ({ getValue }) => money(getValue()) }),
    ]);
  }, [currency, getLabName]);

  return (
    <section aria-labelledby="payout-by-lab-title" className="my-4">
      <h2 id="payout-by-lab-title" className="mb-2 text-left text-base font-semibold">
        By service lab
      </h2>
      <DataTable
        label="Payout by service lab"
        columns={columns}
        data={rows}
        emptyMessage="No completed orders found."
      />
    </section>
  );
}
