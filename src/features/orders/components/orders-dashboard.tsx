"use client";

import { useMemo, useState } from "react";

import { PageCard } from "@/components/shared/page-card";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { Separator } from "@/components/ui/separator";
import { useCapability } from "@/features/billing/queries";
import { useCurrentUser } from "@/features/auth/session-context";
import { downloadCsv } from "@/lib/csv";
import { toDateKey } from "@/lib/format";
import { canPlaceOrders, canSeePatient, isServiceRole } from "@/lib/roles";

import { ordersToCsv } from "../export-orders";
import {
  filterOrders,
  type OrderFlagFilter,
  type OrderSort,
  type OrderStatusFilter,
} from "../filter-orders";
import { useOrdersQuery } from "../queries";
import { OrderFilters } from "./order-filters";
import { OrderGrid } from "./order-grid";
import { OrderStats } from "./order-stats";
import { OrderTable } from "./order-table";
import { OrdersHeading, type OrdersView } from "./orders-heading";

/** The home page: order counters plus the searchable list of orders. */
export function OrdersDashboard() {
  const { userRole } = useCurrentUser();
  const showPatient = canSeePatient(userRole);
  const canExport = useCapability("csvExport");

  const [today] = useState(() => new Date());
  const [view, setView] = useState<OrdersView>("grid");
  const [status, setStatus] = useState<OrderStatusFilter>("all");
  const [flag, setFlag] = useState<OrderFlagFilter>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<OrderSort>("orderId");

  const { data: orders, isPending, isError } = useOrdersQuery();

  const filtered = useMemo(
    () =>
      filterOrders(orders ?? [], {
        status,
        flag,
        search,
        sort,
        includePatient: showPatient,
        today,
      }),
    [orders, status, flag, search, sort, showPatient, today]
  );

  const exportCsv = () => {
    downloadCsv(
      `orders-${toDateKey(new Date())}.csv`,
      ordersToCsv(filtered, { includePrivate: showPatient })
    );
  };

  return (
    <>
      <OrderStats orders={orders ?? []} showCreated={isServiceRole(userRole)} today={today} />
      <PageCard className="min-h-[calc(100vh-12rem)]">
        <OrdersHeading
          view={view}
          onViewChange={setView}
          canAddOrder={canPlaceOrders(userRole)}
          onExport={filtered.length > 0 ? exportCsv : undefined}
          exportLocked={canExport === false}
        />
        <OrderFilters
          search={search}
          onSearchChange={setSearch}
          status={status}
          onStatusChange={setStatus}
          flag={flag}
          onFlagChange={setFlag}
          sort={sort}
          onSortChange={setSort}
          showPatient={showPatient}
        />
        <Separator className="mt-2 mb-4" />
        {isPending ? (
          <LoadingState label="Loading orders" />
        ) : isError ? (
          <ErrorState />
        ) : view === "grid" ? (
          <OrderGrid
            key={`${status}|${flag}|${search}|${sort}`}
            orders={filtered}
            showPatient={showPatient}
            today={today}
          />
        ) : (
          <OrderTable orders={filtered} showPatient={showPatient} today={today} />
        )}
      </PageCard>
    </>
  );
}
