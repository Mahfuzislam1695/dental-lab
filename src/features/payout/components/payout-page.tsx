"use client";

import { useCallback, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";

import { PageCard } from "@/components/shared/page-card";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useLabsQuery } from "@/features/labs/queries";
import { usePayoutOrdersQuery, useSetPayoutStatusMutation } from "@/features/orders/queries";
import { useSettingsQuery } from "@/features/settings/queries";
import { downloadCsv } from "@/lib/csv";
import { toDateKey } from "@/lib/format";
import type { PayoutStatus } from "@/types/order";

import { filterPayoutOrders, payoutToCsv } from "../payout";
import { PayoutByLab } from "./payout-by-lab";
import { PayoutFilters } from "./payout-filters";
import { PayoutSummary } from "./payout-summary";
import { PayoutTable } from "./payout-table";

/** The payout report: completed orders of a period, what they add up to, and who was paid. */
export function PayoutPage() {
  const [currentYear] = useState(() => new Date().getFullYear());
  const [year, setYear] = useState<number | null>(currentYear);
  const [month, setMonth] = useState<number | null>(null);
  const [labId, setLabId] = useState("");

  const { data: orders, isPending, isError } = usePayoutOrdersQuery();
  const { data: labs } = useLabsQuery();
  const { data: settings } = useSettingsQuery();
  const setPayoutStatus = useSetPayoutStatusMutation();
  const currency = settings?.currency ?? "USD";

  const filtered = useMemo(
    () => filterPayoutOrders(orders ?? [], { year, month, labId: labId || null }),
    [orders, year, month, labId]
  );

  const getLabName = useCallback(
    // Orders placed by platform staff belong to no lab.
    (id: string) => labs?.find((lab) => lab._id === id)?.firstName ?? "Platform",
    [labs]
  );

  const changeYear = (nextYear: number | null) => {
    setYear(nextYear);
    // The month belongs to the year it was picked for.
    setMonth(null);
  };

  const changeStatus = useCallback(
    (orderId: number, status: PayoutStatus) => {
      setPayoutStatus.mutate(
        { orderId, status },
        {
          onSuccess: () =>
            toast.success(
              status === "paid"
                ? `Order #${orderId} marked as paid`
                : `Order #${orderId} marked as unpaid`
            ),
          onError: () => toast.error("Couldn't update the payout"),
        }
      );
    },
    [setPayoutStatus]
  );

  const exportCsv = () => {
    downloadCsv(`payout-${toDateKey(new Date())}.csv`, payoutToCsv(filtered, getLabName));
  };

  return (
    <PageCard>
      <div className="m-4">
        <h1 className="sr-only">Payout</h1>
        <div className="flex items-start justify-between gap-4 max-md:flex-col">
          <PayoutFilters
            currentYear={currentYear}
            year={year}
            onYearChange={changeYear}
            month={month}
            onMonthChange={setMonth}
            labs={labs ?? []}
            labId={labId}
            onLabChange={setLabId}
          />
          <Button variant="outline" disabled={filtered.length === 0} onClick={exportCsv}>
            <Download aria-hidden />
            Export CSV
          </Button>
        </div>
        {isPending ? (
          <LoadingState label="Loading payout" />
        ) : isError ? (
          <ErrorState />
        ) : (
          <>
            <PayoutSummary orders={filtered} currency={currency} />
            <PayoutByLab orders={filtered} currency={currency} getLabName={getLabName} />
            <div className="my-4">
              <h2 className="mb-2 text-left text-base font-semibold">Completed orders</h2>
              <PayoutTable
                orders={filtered}
                currency={currency}
                getLabName={getLabName}
                pendingOrderId={
                  setPayoutStatus.isPending ? setPayoutStatus.variables.orderId : undefined
                }
                onSetStatus={changeStatus}
              />
            </div>
          </>
        )}
      </div>
    </PageCard>
  );
}
