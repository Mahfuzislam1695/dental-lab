"use client";

import { useMemo, useState } from "react";

import { formatMoney } from "@/lib/format";
import type { Order, OrderStatus } from "@/types/order";

import {
  ANALYTICS_MONTHS,
  averageTurnaroundDays,
  countByStatus,
  countOpenOrders,
  onTimeRate,
  ordersPerMonth,
  revenuePerMonth,
  topServices,
} from "../analytics";
import { formatCompactMoney } from "../format";
import { AnalyticsKpis } from "./analytics-kpis";
import { CategoryBarChart } from "./category-bar-chart";
import { ChartCard } from "./chart-card";

/** How amounts are shown to a role that may see them. */
export interface MoneyView {
  /** What the amounts are to the viewer: `Revenue` for the platform, `Spend` for a client lab. */
  label: string;
  currency: string;
}

interface AnalyticsDashboardProps {
  orders: Order[];
  /** `null` hides every amount (service labs). */
  money: MoneyView | null;
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  ASSIGNED: "var(--color-status-assigned)",
  "IN PROCESS": "var(--color-status-in-process)",
  PENDING: "var(--color-status-pending)",
  DELIVERED: "var(--color-status-delivered)",
  COMPLETED: "var(--color-status-completed)",
  CANCELLED: "var(--color-status-cancelled)",
};

const PERIOD = `the last ${ANALYTICS_MONTHS} months`;

/** Headline figures and charts computed from the orders the viewer may see. */
export function AnalyticsDashboard({ orders, money }: AnalyticsDashboardProps) {
  const [now] = useState(() => new Date());

  const stats = useMemo(
    () => ({
      monthly: ordersPerMonth(orders, now),
      revenue: revenuePerMonth(orders, now),
      statuses: countByStatus(orders),
      services: topServices(orders),
      openOrders: countOpenOrders(orders),
      turnaroundDays: averageTurnaroundDays(orders),
      onTimeRate: onTimeRate(orders),
    }),
    [orders, now]
  );

  const currentMonth = stats.revenue.at(-1);
  const range = `${stats.monthly[0]?.name ?? ""} to ${stats.monthly.at(-1)?.name ?? ""}`;

  return (
    <>
      <AnalyticsKpis
        totalOrders={orders.length}
        openOrders={stats.openOrders}
        turnaroundDays={stats.turnaroundDays}
        onTimeRate={stats.onTimeRate}
        money={
          money && currentMonth
            ? {
                label: `${money.label} this month`,
                value: formatMoney(currentMonth.amount, money.currency),
                hint: currentMonth.name,
              }
            : undefined
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Orders per month"
          description={`Orders placed in ${PERIOD}`}
          isEmpty={stats.monthly.every((month) => month.count === 0)}
          emptyTitle={`No orders in ${PERIOD}`}
        >
          <CategoryBarChart
            orientation="columns"
            categoryHeading="Month"
            valueHeading="Orders"
            summary={`Orders placed per month, ${range}`}
            data={stats.monthly.map(({ key, label, name, count }) => ({
              key,
              label,
              name,
              value: count,
            }))}
          />
        </ChartCard>
        <ChartCard
          title="Orders by status"
          description="All orders by their current status"
          isEmpty={orders.length === 0}
          emptyTitle="No orders yet"
        >
          <CategoryBarChart
            orientation="bars"
            categoryHeading="Status"
            valueHeading="Orders"
            summary="Number of orders in each status"
            data={stats.statuses.map(({ status, count }) => ({
              key: status,
              label: status,
              value: count,
              color: STATUS_COLORS[status],
            }))}
          />
        </ChartCard>
        {money && (
          <ChartCard
            title={`${money.label} per month`}
            description={`Amount charged in ${PERIOD}, cancelled orders excluded`}
            isEmpty={stats.revenue.every((month) => month.amount === 0)}
            emptyTitle={`No ${money.label.toLowerCase()} in ${PERIOD}`}
          >
            <CategoryBarChart
              orientation="columns"
              categoryHeading="Month"
              valueHeading={money.label}
              summary={`${money.label} per month, ${range}`}
              formatValue={(cents) => formatMoney(cents, money.currency)}
              formatTick={(cents) => formatCompactMoney(cents, money.currency)}
              data={stats.revenue.map(({ key, label, name, amount }) => ({
                key,
                label,
                name,
                value: amount,
              }))}
            />
          </ChartCard>
        )}
        <ChartCard
          title="Top services"
          description="Most ordered products, by teeth or arches ordered"
          isEmpty={stats.services.length === 0}
          emptyTitle="No services ordered yet"
        >
          <CategoryBarChart
            orientation="bars"
            categoryHeading="Service"
            valueHeading="Units"
            summary="The most ordered services by units"
            data={stats.services.map(({ productName, units }) => ({
              key: productName,
              label: productName,
              value: units,
            }))}
          />
        </ChartCard>
      </div>
    </>
  );
}
