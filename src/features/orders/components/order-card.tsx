import Link from "next/link";
import { CalendarClock, User } from "lucide-react";

import { OverdueBadge, RushBadge } from "@/components/shared/order-flags";
import { ServiceIcon } from "@/components/shared/service-icon";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { formatDateKey } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/order";

import { describeDue } from "../attention";
import { isOverdue } from "../due-date";
import { getPatientName } from "../filter-orders";

interface OrderCardProps {
  order: Order;
  showPatient: boolean;
  today: Date;
}

/** The first product of an order and how many other products it has. */
export function getProductSummary(order: Pick<Order, "serviceDetails">): string {
  const names = [...new Set(order.serviceDetails.map((service) => service.productName))];
  if (names.length === 0) return "";
  return names.length === 1 ? names[0] : `${names[0]} +${names.length - 1}`;
}

export function OrderCard({ order, showPatient, today }: OrderCardProps) {
  const first = order.serviceDetails.at(0);
  const due = describeDue(order, today);
  const late = isOverdue(order, today);

  return (
    <li className="rounded-xl border border-rule bg-surface shadow-order-card transition-[border-color,box-shadow,translate] hover:-translate-y-0.5 hover:border-brand-solid-fg/50 hover:shadow-paper-raised motion-reduce:hover:translate-y-0">
      <Link
        href={`/order/${order.orderId}`}
        className="flex h-full flex-col gap-3 rounded-xl p-4 text-left focus-visible:outline-2 focus-visible:outline-ring"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-xs font-medium tracking-wider text-label">
            #{order.orderId}
          </p>
          <OrderStatusBadge status={order.status} />
        </div>
        <div className="flex items-center gap-3">
          {first && <ServiceIcon service={first.serviceName} className="size-12" />}
          <p className="min-w-0 font-heading text-lg leading-6 font-semibold wrap-break-word text-ink">
            {getProductSummary(order)}
          </p>
        </div>
        {(order.priority === "rush" || late) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {order.priority === "rush" && <RushBadge />}
            {late && <OverdueBadge />}
          </div>
        )}
        <div className="mt-auto flex flex-col gap-1 border-t border-rule pt-3 text-sm text-ink-soft">
          <p className="flex flex-wrap items-center gap-x-2">
            <CalendarClock aria-hidden className="size-4 shrink-0 text-hint" />
            <span className="sr-only">Due date</span>
            <span className="whitespace-nowrap">{formatDateKey(order.dueDate)}</span>
            {due && (
              <span
                className={cn(
                  "text-xs whitespace-nowrap",
                  late ? "font-medium text-rush" : "text-label"
                )}
              >
                {due}
              </span>
            )}
          </p>
          {showPatient && (
            <p className="flex items-center gap-2">
              <User aria-hidden className="size-4 shrink-0 text-hint" />
              <span className="sr-only">Patient</span>
              <span className="min-w-0 truncate">{getPatientName(order)}</span>
            </p>
          )}
        </div>
      </Link>
    </li>
  );
}
