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
  { view: "grid", label: "Grid view", icon: LayoutGrid, shape: "rounded-l-lg" },
  { view: "list", label: "List view", icon: List, shape: "rounded-r-lg" },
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
    <div className="mb-4 flex justify-between gap-2 text-left max-md:flex-col">
      <h1 className="text-base font-bold">Orders</h1>
      <div className="flex flex-wrap gap-4">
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
          className="flex items-center gap-1 rounded-lg border border-add-order px-3 py-1 text-add-order dark:border-brand-fg dark:text-brand-fg transition-colors hover:bg-pale-button focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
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
            className="flex items-center gap-1 rounded-lg bg-add-order px-4 py-1 text-white transition-opacity hover:opacity-90"
          >
            <Plus aria-hidden className="size-6" />
            Add Order
          </Link>
        )}
        <div role="group" aria-label="Order layout" className="flex">
          {VIEWS.map(({ view: option, label, icon: Icon, shape }) => (
            <button
              key={option}
              type="button"
              aria-label={label}
              aria-pressed={view === option}
              onClick={() => onViewChange(option)}
              className={cn(
                "flex items-center justify-center px-2 py-0.5 text-white transition-colors",
                shape,
                view === option ? "bg-azure" : "bg-toggle"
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
