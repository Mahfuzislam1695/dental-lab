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
    <li className="rounded-lg shadow-order-card">
      <Link
        href={`/order/${order.orderId}`}
        className="block h-full rounded-lg p-4 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <div className="flex items-center gap-2">
          {first && <ServiceIcon service={first.serviceName} />}
          <div className="min-w-0 text-left text-sm font-bold">
            <p className="wrap-break-word">{getProductSummary(order)}</p>
            <p>#{order.orderId}</p>
          </div>
        </div>
        <p className="mt-2 flex items-center gap-2 text-ink-soft">
          <CalendarClock aria-hidden className="size-4 shrink-0 text-[#868686]" />
          <span className="sr-only">Due date</span>
          {formatDateKey(order.dueDate)}
        </p>
        {showPatient && (
          <p className="flex items-center gap-2 text-ink-soft">
            <User aria-hidden className="size-4 shrink-0 text-[#868686]" />
            <span className="sr-only">Patient</span>
            <span className="min-w-0 truncate">{getPatientName(order)}</span>
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-left">
          <OrderStatusBadge status={order.status} />
          {order.priority === "rush" && <RushBadge />}
          {isOverdue(order, today) && <OverdueBadge />}
        </div>
      </Link>
    </li>
  );
}
