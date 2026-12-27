import Link from "next/link";
import { CalendarClock, User } from "lucide-react";

import { OverdueBadge, RushBadge } from "@/components/shared/order-flags";
import { ServiceIcon } from "@/components/shared/service-icon";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { formatDateKey } from "@/lib/format";
import type { Order } from "@/types/order";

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
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-rule pt-3">
          <div className="flex min-w-0 flex-col gap-1 text-sm text-ink-soft">
            <p className="flex items-center gap-2">
              <CalendarClock aria-hidden className="size-4 shrink-0 text-hint" />
              <span className="sr-only">Due date</span>
              {formatDateKey(order.dueDate)}
            </p>
            {showPatient && (
              <p className="flex items-center gap-2">
                <User aria-hidden className="size-4 shrink-0 text-hint" />
                <span className="sr-only">Patient</span>
                <span className="min-w-0 truncate">{getPatientName(order)}</span>
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {order.priority === "rush" && <RushBadge />}
            {isOverdue(order, today) && <OverdueBadge />}
          </div>
        </div>
      </Link>
    </li>
  );
}
