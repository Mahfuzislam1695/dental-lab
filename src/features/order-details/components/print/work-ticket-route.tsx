"use client";

import { OrderPrintPage } from "./order-print-page";
import { useOrderIdParam } from "./use-order-id-param";
import { WorkTicket } from "./work-ticket";

/** Printable work ticket of the order named in the URL. */
export function WorkTicketRoute() {
  const orderId = useOrderIdParam();
  return (
    <OrderPrintPage orderId={orderId}>{(order) => <WorkTicket order={order} />}</OrderPrintPage>
  );
}
