"use client";

import Link from "next/link";
import { Download, LayoutGrid, List, Lock, Plus } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

export type OrdersView = "grid" | "list";

interface OrdersHeadingProps {
  view: OrdersView;
  onViewChange: (view: OrdersView) => void;
  canAddOrder: boolean;
  /** Downloads the listed orders as CSV. Omitted while there is nothing to export. */
  onExport?: () => void;
  /** True when the lab's plan does not include the CSV export. */
  exportLocked?: boolean;
}

const VIEWS = [
  { view: "grid", label: "Grid view", icon: LayoutGrid, shape: "" },
  { view: "list", label: "List view", icon: List, shape: "border-l border-input" },
] as const;

/** "Orders" title with the CSV export, the Add Order link and the grid / list switch. */
export function OrdersHeading({
  view,
  onViewChange,
  canAddOrder,
  onExport,
  exportLocked = false,
}: OrdersHeadingProps) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3 text-left max-md:flex-col max-md:items-start">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Orders</h1>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!exportLocked && !onExport}
          onClick={
            exportLocked
              ? () =>
                  toast.info("CSV export is not part of your plan.", {
                    description: "Plans that include it are listed under Billing.",
                  })
              : onExport
          }
          className="flex h-9 items-center gap-1.5 rounded-lg border border-input bg-surface px-3 text-sm font-medium text-ink transition-colors hover:border-brand-solid-fg hover:bg-pale-button focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          {exportLocked ? (
            <Lock aria-hidden className="size-4" />
          ) : (
            <Download aria-hidden className="size-4" />
          )}
          Export CSV
        </button>
        {canAddOrder && (
          <Link
            href="/orders/add"
            className="flex h-9 items-center gap-1.5 rounded-lg bg-brand-solid pr-4 pl-3 text-sm font-semibold text-white shadow-paper transition-colors hover:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-solid-fg"
          >
            <Plus aria-hidden className="size-4" />
            Add Order
          </Link>
        )}
        <div
          role="group"
          aria-label="Order layout"
          className="flex h-9 overflow-hidden rounded-lg border border-input bg-surface"
        >
          {VIEWS.map(({ view: option, label, icon: Icon, shape }) => (
            <button
              key={option}
              type="button"
              aria-label={label}
              aria-pressed={view === option}
              onClick={() => onViewChange(option)}
              className={cn(
                "flex w-9 items-center justify-center transition-colors",
                shape,
                view === option
                  ? "bg-brand-solid text-white"
                  : "text-label hover:bg-pale-button hover:text-ink"
              )}
            >
              <Icon className="size-5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
