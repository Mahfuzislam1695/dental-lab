"use client";

import { PageCard } from "@/components/shared/page-card";
import { ErrorState } from "@/components/shared/states";
import { useCurrentUser } from "@/features/auth/session-context";
import { canSeePatient } from "@/lib/roles";

import { Invoice } from "./invoice";
import { OrderPrintPage } from "./order-print-page";
import { useOrderIdParam } from "./use-order-id-param";

/** Printable invoice of the order named in the URL. Service labs never see what was paid. */
export function InvoiceRoute() {
  const orderId = useOrderIdParam();
  const user = useCurrentUser();

  if (!canSeePatient(user.userRole)) {
    return (
      <PageCard>
        <ErrorState
          title="Not available"
          description="Invoices are not available to service labs."
        />
      </PageCard>
    );
  }

  return <OrderPrintPage orderId={orderId}>{(order) => <Invoice order={order} />}</OrderPrintPage>;
}
