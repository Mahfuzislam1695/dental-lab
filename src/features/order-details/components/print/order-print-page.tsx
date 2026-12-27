"use client";

import { PageCard } from "@/components/shared/page-card";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { useOrderQuery } from "@/features/orders/queries";
import { isApiError } from "@/lib/api-error";
import type { Order } from "@/types/order";

import { PrintToolbar } from "./print-toolbar";

const NOT_FOUND = (
  <ErrorState
    title="Order not found"
    description="This order does not exist or is not available to your lab."
  />
);

interface OrderPrintPageProps {
  orderId: number;
  /** Renders the document once the order is loaded. */
  children: (order: Order) => React.ReactNode;
}

/**
 * Loads an order and frames a printable document: a sheet of paper on screen,
 * the bare document on paper.
 */
export function OrderPrintPage({ orderId, children }: OrderPrintPageProps) {
  const { data: order, isPending, isError, error } = useOrderQuery(orderId);

  return (
    <PageCard className="print:mt-0 print:min-h-0 print:rounded-none print:p-0">
      {!Number.isInteger(orderId) ? (
        NOT_FOUND
      ) : isPending ? (
        <LoadingState label="Loading order" />
      ) : isError ? (
        isApiError(error, "NOT_FOUND") ? (
          NOT_FOUND
        ) : (
          <ErrorState />
        )
      ) : (
        <>
          <PrintToolbar orderId={order.orderId} />
          <article className="mx-auto mt-4 flex max-w-[210mm] flex-col gap-6 rounded-lg border border-card-line p-8 text-left text-sm text-strong max-md:p-4 print:mt-0 print:max-w-none print:rounded-none print:border-0 print:p-0">
            {children(order)}
          </article>
        </>
      )}
    </PageCard>
  );
}
