import { CalendarCheck, ClipboardList, FolderOpen, Timer, Wallet } from "lucide-react";

import { formatCount, formatDays, formatRate } from "../format";
import { KpiTile } from "./kpi-tile";

interface AnalyticsKpisProps {
  totalOrders: number;
  openOrders: number;
  /** Mean days from creation to completion; `null` without completed orders. */
  turnaroundDays: number | null;
  /** Share (0 to 1) of orders completed by their due date; `null` without completed orders. */
  onTimeRate: number | null;
  /** The money tile; left out for roles that do not see amounts. */
  money?: { label: string; value: string; hint: string };
}

const NO_COMPLETED_ORDERS = "No completed orders yet";

/** The row of headline figures above the charts. */
export function AnalyticsKpis({
  totalOrders,
  openOrders,
  turnaroundDays,
  onTimeRate,
  money,
}: AnalyticsKpisProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-4">
      <KpiTile
        label="Total orders"
        value={formatCount(totalOrders)}
        hint="All time"
        icon={ClipboardList}
      />
      <KpiTile
        label="Open orders"
        value={formatCount(openOrders)}
        hint="Not completed or cancelled"
        icon={FolderOpen}
      />
      <KpiTile
        label="Average turnaround"
        value={formatDays(turnaroundDays)}
        hint={turnaroundDays === null ? NO_COMPLETED_ORDERS : "Created to completed"}
        icon={Timer}
      />
      <KpiTile
        label="On-time rate"
        value={formatRate(onTimeRate)}
        hint={onTimeRate === null ? NO_COMPLETED_ORDERS : "Completed by the due date"}
        icon={CalendarCheck}
      />
      {money && <KpiTile label={money.label} value={money.value} hint={money.hint} icon={Wallet} />}
    </div>
  );
}
