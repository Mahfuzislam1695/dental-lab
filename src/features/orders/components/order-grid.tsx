"use client";

import { useState } from "react";

import { PagePagination } from "@/components/shared/page-pagination";
import { EmptyState } from "@/components/shared/states";
import type { Order } from "@/types/order";

import { OrderCard } from "./order-card";

const ORDERS_PER_PAGE = 15;

interface OrderGridProps {
  orders: Order[];
  showPatient: boolean;
  today: Date;
}

/**
 * Orders as cards, 15 to a page. Give it a `key` built from the active filters
 * so paging starts over when they change.
 */
export function OrderGrid({ orders, showPatient, today }: OrderGridProps) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(orders.length / ORDERS_PER_PAGE));
  // Orders can disappear while a later page is open, e.g. after a cancellation.
  const currentPage = Math.min(page, pageCount);
  const visible = orders.slice((currentPage - 1) * ORDERS_PER_PAGE, currentPage * ORDERS_PER_PAGE);

  if (orders.length === 0) {
    return <EmptyState title="No orders found" />;
  }

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {visible.map((order) => (
          <OrderCard key={order._id} order={order} showPatient={showPatient} today={today} />
        ))}
      </ul>
      <div className="mt-4">
        <PagePagination page={currentPage} pageCount={pageCount} onPageChange={setPage} />
      </div>
    </>
  );
}
