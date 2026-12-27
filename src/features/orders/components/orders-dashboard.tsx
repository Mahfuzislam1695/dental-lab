"use client";

import { useMemo, useRef, useState } from "react";

import { getNavItems } from "@/components/layout/nav-items";
import { PageCard } from "@/components/shared/page-card";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { Separator } from "@/components/ui/separator";
import { useCapability } from "@/features/billing/queries";
import { useCurrentUser } from "@/features/auth/session-context";
import { downloadCsv } from "@/lib/csv";
import { toDateKey } from "@/lib/format";
import { canPlaceOrders, canSeePatient, isServiceRole } from "@/lib/roles";

import { getAttentionItems, isOpenOrder } from "../attention";
import { ordersToCsv } from "../export-orders";
import {
  filterOrders,
  type OrderFlagFilter,
  type OrderSort,
  type OrderStatusFilter,
} from "../filter-orders";
import { useOrdersQuery } from "../queries";
import { AttentionPanel } from "./attention-panel";
import { DashboardWelcome } from "./dashboard-welcome";
import { OrderFilters } from "./order-filters";
import { OrderGrid } from "./order-grid";
import { OrderStats } from "./order-stats";
import { OrderTable } from "./order-table";
import { PipelinePanel } from "./pipeline-panel";
import { OrdersHeading, type OrdersView } from "./orders-heading";

/** The home page: what needs attention, where orders stand, and the searchable list of orders. */
export function OrdersDashboard() {
  const { userRole, firstName } = useCurrentUser();
  const listRef = useRef<HTMLElement>(null);
  const canSeeAnalytics = useCapability("analytics");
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

  const all = orders ?? [];
  const forServiceLab = isServiceRole(userRole);
  const attention = useMemo(
    () => getAttentionItems(orders ?? [], forServiceLab, today),
    [orders, forServiceLab, today]
  );

  /** Applies a filter chosen in the overview and brings the list into view. */
  const showOrders = (nextStatus: OrderStatusFilter, nextFlag: OrderFlagFilter) => {
    setStatus(nextStatus);
    setFlag(nextFlag);
    setSearch("");
    listRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <>
      <DashboardWelcome
        firstName={firstName}
        today={today}
        attentionCount={attention.length}
        openCount={all.filter(isOpenOrder).length}
        canAddOrder={canPlaceOrders(userRole)}
        canSeeAnalytics={
          canSeeAnalytics === true &&
          getNavItems(userRole).some((item) => item.href === "/analytics")
        }
      />
      <div className="mt-4">
        <OrderStats orders={all} showCreated={forServiceLab} today={today} onSelect={showOrders} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <AttentionPanel items={attention} showPatient={showPatient} today={today} />
        <PipelinePanel orders={all} onSelect={(next) => showOrders(next, "all")} today={today} />
      </div>
      <PageCard ref={listRef} className="min-h-0 scroll-mt-20">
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
