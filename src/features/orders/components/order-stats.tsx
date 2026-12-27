import { CalendarDays, ClipboardCheck, Timer, TriangleAlert } from "lucide-react";

import type { Order, OrderStatus } from "@/types/order";

import { countDueWithin } from "../attention";
import { isOverdue } from "../due-date";
import type { OrderFlagFilter, OrderStatusFilter } from "../filter-orders";
import { StatCard } from "./stat-card";

interface OrderStatsProps {
  orders: Order[];
  /** Service labs see how many orders they received instead of the pending count. */
  showCreated: boolean;
  today: Date;
  /** Filters the order list to the orders behind a figure. */
  onSelect: (status: OrderStatusFilter, flag: OrderFlagFilter) => void;
}

export function OrderStats({ orders, showCreated, today, onSelect }: OrderStatsProps) {
  const count = (status: OrderStatus) => orders.filter((order) => order.status === status).length;
  const dueThisWeek = countDueWithin(orders, 7, today);
  const rush = orders.filter(
    (order) => order.priority === "rush" && order.status === "IN PROCESS"
  ).length;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {showCreated ? (
        <StatCard
          title="Created Orders"
          value={orders.length}
          icon={CalendarDays}
          tone="blue"
          hint={`${count("ASSIGNED")} waiting to be started`}
          onSelect={() => onSelect("all", "all")}
        />
      ) : (
        <StatCard
          title="Pending Orders"
          value={count("PENDING")}
          icon={CalendarDays}
          tone="blue"
          hint={`${count("ASSIGNED")} more assigned to a lab`}
          onSelect={() => onSelect("PENDING", "all")}
        />
      )}
      <StatCard
        title="Orders in progress"
        value={count("IN PROCESS")}
        icon={Timer}
        tone="amber"
        hint={rush > 0 ? `${rush} of them rush` : `${dueThisWeek} due within 7 days`}
        onSelect={() => onSelect("IN PROCESS", "all")}
      />
      <StatCard
        title="Overdue orders"
        value={orders.filter((order) => isOverdue(order, today)).length}
        icon={TriangleAlert}
        tone="red"
        hint="Past the due day, not delivered"
        onSelect={() => onSelect("all", "overdue")}
      />
      <StatCard
        title="Completed orders"
        value={count("COMPLETED")}
        icon={ClipboardCheck}
        tone="green"
        hint={`${count("DELIVERED")} delivered, not yet accepted`}
        onSelect={() => onSelect("COMPLETED", "all")}
      />
    </div>
  );
}
