import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";

const CHIPS: Record<OrderStatus, { label: string; className: string }> = {
  ASSIGNED: { label: "ASSIGNED", className: "bg-status-assigned" },
  PENDING: { label: "PENDING", className: "bg-status-pending" },
  "IN PROCESS": { label: "IN PROGRESS", className: "bg-status-in-process" },
  DELIVERED: { label: "DELIVERED", className: "bg-status-delivered" },
  COMPLETED: { label: "COMPLETED", className: "bg-status-completed-alt" },
  CANCELLED: { label: "CANCELLED", className: "bg-status-cancelled" },
};

/** The order's status as shown in the header of its details page. */
export function OrderStatusChip({ status }: { status: OrderStatus }) {
  const { label, className } = CHIPS[status];
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full px-3 font-mono text-xs font-medium tracking-wider whitespace-nowrap text-white uppercase",
        className
      )}
    >
      <span className="sr-only">Status: </span>
      {label}
    </span>
  );
}
