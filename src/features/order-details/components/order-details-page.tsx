"use client";

import { PageCard } from "@/components/shared/page-card";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { useOrderQuery } from "@/features/orders/queries";
import { isApiError } from "@/lib/api-error";

import { OrderDetailsContent } from "./order-details-content";

const NOT_FOUND = (
  <ErrorState
    title="Order not found"
    description="This order does not exist or is not available to your lab."
  />
);

export function OrderDetailsPage({ orderId }: { orderId: number }) {
  const { data: order, isPending, isError, error } = useOrderQuery(orderId);

  return (
    <PageCard>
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
        // Keyed so edits in progress never carry over to another order.
        <OrderDetailsContent key={order._id} order={order} />
      )}
    </PageCard>
  );
}
