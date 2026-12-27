import { CalendarDays, ClipboardCheck, Timer, TriangleAlert } from "lucide-react";

import type { Order, OrderStatus } from "@/types/order";

import { isOverdue } from "../due-date";
import { StatCard } from "./stat-card";

interface OrderStatsProps {
  orders: Order[];
  /** Service labs see how many orders they received instead of the pending count. */
  showCreated: boolean;
  today: Date;
}

export function OrderStats({ orders, showCreated, today }: OrderStatsProps) {
  const count = (status: OrderStatus) => orders.filter((order) => order.status === status).length;

  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {showCreated ? (
        <StatCard title="Created Orders" value={orders.length} icon={CalendarDays} />
      ) : (
        <StatCard title="Pending Orders" value={count("PENDING")} icon={CalendarDays} />
      )}
      <StatCard title="Orders in progress" value={count("IN PROCESS")} icon={Timer} />
      <StatCard
        title="Overdue orders"
        value={orders.filter((order) => isOverdue(order, today)).length}
        icon={TriangleAlert}
      />
      <StatCard title="Completed orders" value={count("COMPLETED")} icon={ClipboardCheck} />
    </div>
  );
}
