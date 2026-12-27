import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";
import type { AccountStatus } from "@/types/user";

const ORDER_STATUS_CLASS: Record<OrderStatus, string> = {
  ASSIGNED: "bg-status-assigned",
  PENDING: "bg-status-pending",
  "IN PROCESS": "bg-status-in-process",
  DELIVERED: "bg-status-delivered",
  COMPLETED: "bg-status-completed",
  CANCELLED: "bg-status-cancelled",
};

/** Coloured pill for an order's status, as used in lists and cards. */
export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 max-w-28 items-center justify-center rounded-full px-2.5 font-mono text-[11px] font-medium tracking-wider whitespace-nowrap text-white uppercase",
        ORDER_STATUS_CLASS[status],
        className
      )}
    >
      {status}
    </span>
  );
}

/** Active / Inactive pill for accounts. */
export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const active = status === "ACTIVE";
  return (
    <span
      className={cn(
        "inline-flex h-6 max-w-20 items-center justify-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        active ? "bg-active-bg text-active" : "bg-inactive-bg text-inactive"
      )}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}
