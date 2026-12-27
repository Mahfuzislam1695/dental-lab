import Link from "next/link";
import { ArrowRight, CircleCheckBig } from "lucide-react";

import { ServiceIcon } from "@/components/shared/service-icon";
import { formatDateKey } from "@/lib/format";
import { cn } from "@/lib/utils";

import {
  ATTENTION_LABELS,
  describeDue,
  type AttentionItem,
  type AttentionReason,
} from "../attention";
import { getPatientName } from "../filter-orders";
import { getProductSummary } from "./order-card";

const REASON_CLASSES: Record<AttentionReason, string> = {
  overdue: "bg-rose-100 text-rose-800 dark:bg-rose-400/15 dark:text-rose-300",
  accept: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300",
  start: "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300",
  rush: "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300",
  dueSoon: "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300",
};

/** How many orders the panel lists before it says how many more there are. */
const MAX_ITEMS = 5;

interface AttentionPanelProps {
  items: AttentionItem[];
  showPatient: boolean;
  today: Date;
}

/** The orders to look at first, each with the reason and a direct link. */
export function AttentionPanel({ items, showPatient, today }: AttentionPanelProps) {
  const shown = items.slice(0, MAX_ITEMS);

  return (
    <section
      aria-labelledby="attention-heading"
      className="flex flex-col rounded-2xl border border-rule bg-surface p-5 text-left shadow-paper"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="attention-heading" className="text-lg font-semibold text-ink">
          Needs your attention
        </h2>
        {items.length > 0 && (
          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-rose-800 dark:bg-rose-400/15 dark:text-rose-300">
            {items.length}
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
          <CircleCheckBig aria-hidden className="size-9 text-emerald-600 dark:text-emerald-400" />
          <p className="font-medium text-ink">All caught up</p>
          <p className="text-sm text-label">No order is late, rush or waiting for you.</p>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-rule">
          {shown.map(({ order, reason }) => {
            const first = order.serviceDetails.at(0);
            return (
              <li key={order.orderId}>
                <Link
                  href={`/order/${order.orderId}`}
                  className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-tile focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {first && <ServiceIcon service={first.serviceName} className="size-10" />}
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-mono text-xs font-medium text-label">
                        #{order.orderId}
                      </span>
                      <span className="font-medium text-ink">{getProductSummary(order)}</span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          REASON_CLASSES[reason]
                        )}
                      >
                        {ATTENTION_LABELS[reason]}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-label">
                      {showPatient && `${getPatientName(order)} · `}
                      {describeDue(order, today) || `Due ${formatDateKey(order.dueDate)}`}
                    </span>
                  </span>
                  <ArrowRight
                    aria-hidden
                    className="size-4 shrink-0 text-hint transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {items.length > MAX_ITEMS && (
        <p className="mt-2 text-sm text-label">
          and {items.length - MAX_ITEMS} more in the list below.
        </p>
      )}
    </section>
  );
}
