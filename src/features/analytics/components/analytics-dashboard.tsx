"use client";

import { useMemo, useState } from "react";

import { RadioFilter } from "@/components/shared/radio-filter";
import { formatMoney } from "@/lib/format";
import type { Order, OrderStatus } from "@/types/order";

import {
  ANALYTICS_MONTHS,
  ANALYTICS_PERIODS,
  averageTurnaroundDays,
  countByStatus,
  countOpenOrders,
  getMonthChange,
  onTimeRate,
  ordersPerMonth,
  revenuePerMonth,
  topServices,
  type AnalyticsPeriod,
  type MonthChange,
} from "../analytics";
import { formatCompactMoney, formatCount } from "../format";
import { AnalyticsKpis } from "./analytics-kpis";
import { CategoryBarChart } from "./category-bar-chart";
import { ChartCard } from "./chart-card";
import type { KpiDelta } from "./kpi-tile";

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

const PERIOD_OPTIONS = ANALYTICS_PERIODS.map((months) => ({
  value: String(months),
  label: `${months} months`,
}));

/** Sentence-case names of the statuses for the chart axis. */
const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  ASSIGNED: "Assigned",
  "IN PROCESS": "In process",
  PENDING: "Pending",
  DELIVERED: "Delivered",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

/** A signed change for a tile; `undefined` when there is nothing to compare with. */
function toDelta(
  change: MonthChange | null,
  format: (value: number) => string
): KpiDelta | undefined {
  if (!change) return undefined;
  const diff = change.current - change.previous;
  return {
    text: diff === 0 ? "No change" : `${diff > 0 ? "+" : "−"}${format(Math.abs(diff))}`,
    direction: diff === 0 ? "flat" : diff > 0 ? "up" : "down",
    comparedWith: `vs ${change.previousName}`,
  };
}

/** Headline figures and charts computed from the orders the viewer may see. */
export function AnalyticsDashboard({ orders, money }: AnalyticsDashboardProps) {
  const [now] = useState(() => new Date());
  const [months, setMonths] = useState<AnalyticsPeriod>(ANALYTICS_MONTHS);

  const stats = useMemo(
    () => ({
      monthly: ordersPerMonth(orders, now, months),
      revenue: revenuePerMonth(orders, now, months),
      statuses: countByStatus(orders),
      services: topServices(orders),
      openOrders: countOpenOrders(orders),
      turnaroundDays: averageTurnaroundDays(orders),
      onTimeRate: onTimeRate(orders),
    }),
    [orders, now, months]
  );

  const period = `the last ${months} months`;
  const currentMonth = stats.monthly.at(-1);
  const currentRevenue = stats.revenue.at(-1);
  const range = `${stats.monthly[0]?.name ?? ""} to ${stats.monthly.at(-1)?.name ?? ""}`;
  const periodOrders = stats.monthly.reduce((sum, month) => sum + month.count, 0);
  const periodRevenue = stats.revenue.reduce((sum, month) => sum + month.amount, 0);
  const topService = stats.services.at(0);

  const orderChange = getMonthChange(
    stats.monthly.map((month) => ({ ...month, value: month.count }))
  );
  const revenueChange = getMonthChange(
    stats.revenue.map((month) => ({ ...month, value: month.amount }))
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rule bg-linear-to-r from-pale-button to-surface px-5 py-4 text-left">
        <p className="min-w-0 text-ink-soft">
          <span className="font-semibold text-ink">
            {formatCount(periodOrders)} {periodOrders === 1 ? "order" : "orders"}
          </span>{" "}
          in {period}
          {money && periodRevenue > 0 && (
            <>
              ,{" "}
              <span className="font-semibold text-ink">
                {formatMoney(periodRevenue, money.currency)}
              </span>{" "}
              {money.label.toLowerCase()}
            </>
          )}
          .
          {topService && (
            <>
              {" "}
              Most ordered: <span className="font-semibold text-ink">{topService.productName}</span>
              .
            </>
          )}
        </p>
        <RadioFilter
          legend="Period of the monthly charts"
          options={PERIOD_OPTIONS}
          value={String(months)}
          onChange={(value) => setMonths(Number(value) as AnalyticsPeriod)}
        />
      </div>
      <AnalyticsKpis
        totalOrders={orders.length}
        openOrders={stats.openOrders}
        monthOrders={{
          value: currentMonth?.count ?? 0,
          name: currentMonth?.name ?? "",
          delta: toDelta(orderChange, formatCount),
        }}
        turnaroundDays={stats.turnaroundDays}
        onTimeRate={stats.onTimeRate}
        money={
          money && currentRevenue
            ? {
                label: `${money.label} this month`,
                value: formatMoney(currentRevenue.amount, money.currency),
                hint: currentRevenue.name,
                delta: toDelta(revenueChange, (cents) => formatMoney(cents, money.currency)),
              }
            : undefined
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Orders per month"
          description={`Orders placed in ${period}`}
          total={formatCount(periodOrders)}
          isEmpty={stats.monthly.every((month) => month.count === 0)}
          emptyTitle={`No orders in ${period}`}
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
        {money && (
          <ChartCard
            title={`${money.label} per month`}
            description={`Amount charged in ${period}, cancelled orders excluded`}
            total={formatMoney(periodRevenue, money.currency)}
            isEmpty={stats.revenue.every((month) => month.amount === 0)}
            emptyTitle={`No ${money.label.toLowerCase()} in ${period}`}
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
          title="Orders by status"
          description="All orders by their current status"
          total={formatCount(orders.length)}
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
              label: ORDER_STATUS_LABELS[status],
              value: count,
            }))}
          />
        </ChartCard>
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
