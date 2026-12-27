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
        "inline-flex h-6 max-w-28 items-center justify-center rounded-lg px-4 py-1 text-[13px] whitespace-nowrap text-white",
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
        "inline-flex h-6 max-w-20 items-center justify-center rounded-2xl px-2 py-1 text-sm whitespace-nowrap",
        active ? "bg-active-bg text-active" : "bg-inactive-bg text-inactive"
      )}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}
