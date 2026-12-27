import { format } from "date-fns";

import { cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types/order";

import { getDueDays } from "../attention";
import type { OrderStatusFilter } from "../filter-orders";

const STAGES: readonly { status: OrderStatus; label: string; className: string }[] = [
  { status: "PENDING", label: "Pending", className: "bg-status-pending" },
  { status: "ASSIGNED", label: "Assigned", className: "bg-status-assigned" },
  { status: "IN PROCESS", label: "In process", className: "bg-status-in-process" },
  { status: "DELIVERED", label: "Delivered", className: "bg-status-delivered" },
  { status: "COMPLETED", label: "Completed", className: "bg-status-completed" },
  { status: "CANCELLED", label: "Cancelled", className: "bg-status-cancelled" },
];

interface PipelinePanelProps {
  orders: Order[];
  /** Filters the order list to one status. */
  onSelect: (status: OrderStatusFilter) => void;
  today: Date;
}

/**
 * Where all orders stand: one bar split by status, a count per status that
 * filters the list, and the open orders due on each of the coming days.
 */
export function PipelinePanel({ orders, onSelect, today }: PipelinePanelProps) {
  const counts = STAGES.map((stage) => ({
    ...stage,
    count: orders.filter((order) => order.status === stage.status).length,
  }));
  const total = orders.length;

  return (
    <section
      aria-labelledby="pipeline-heading"
      className="rounded-2xl border border-rule bg-surface p-5 text-left shadow-paper"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="pipeline-heading" className="text-lg font-semibold text-ink">
          Where orders stand
        </h2>
        <p className="text-sm text-label">
          <span className="font-mono font-semibold text-ink">{total}</span> in total
        </p>
      </div>
      <div aria-hidden className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full bg-tile">
        {counts
          .filter(({ count }) => count > 0)
          .map(({ status, className, count }) => (
            <span key={status} className={className} style={{ flexGrow: count }} />
          ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {counts.map(({ status, label, className, count }) => (
          <li key={status}>
            <button
              type="button"
              onClick={() => onSelect(status)}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-rule px-3 py-2 text-left transition-colors hover:border-strong/25 hover:bg-tile focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="flex min-w-0 items-center gap-2 text-sm text-ink-soft">
                <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", className)} />
                <span className="truncate">{label}</span>
              </span>
              <span className="font-mono text-sm font-semibold text-ink tabular-nums">{count}</span>
            </button>
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-sm font-semibold text-ink">Due in the next 7 days</h3>
      <ol className="mt-3 grid grid-cols-7 gap-1.5">
        {getDueDays(orders, 7, today).map(({ dateKey, date, count }, index) => (
          <li
            key={dateKey}
            className={cn(
              "flex flex-col items-center rounded-xl border px-1 py-2.5 text-center",
              count > 0
                ? "border-amber-300 bg-amber-50 dark:border-amber-400/30 dark:bg-amber-400/10"
                : "border-rule bg-tile"
            )}
          >
            <span className="font-mono text-[10px] tracking-wider text-label uppercase">
              {index === 0 ? "Today" : format(date, "EEE")}
            </span>
            <span className="font-heading text-lg leading-6 font-semibold text-ink">
              {format(date, "d")}
            </span>
            <span
              className={cn(
                "mt-1 rounded-full px-1.5 font-mono text-xs font-semibold tabular-nums",
                count > 0 ? "bg-amber-500 text-[#2a1a00]" : "text-label"
              )}
            >
              {count}
              <span className="sr-only"> {count === 1 ? "order" : "orders"} due</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
