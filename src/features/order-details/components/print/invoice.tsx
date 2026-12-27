import { getPriceLines } from "@/features/orders/pricing";
import { formatDate, formatMoney } from "@/lib/format";
import type { Order } from "@/types/order";

import { DocumentFields } from "./document-fields";
import { DocumentHeader } from "./document-header";
import { DocumentSection } from "./document-section";
import { InvoiceLinesTable } from "./invoice-lines-table";
import { InvoiceTotals } from "./invoice-totals";

/** What the client lab paid for an order. */
export function Invoice({ order }: { order: Order }) {
  const { paymentInfo } = order;
  const formatAmount = (cents: number) => formatMoney(cents, paymentInfo.currency);

  return (
    <>
      <DocumentHeader title="Invoice" orderId={order.orderId} />

      <DocumentFields
        fields={[
          { label: "Paid on", value: formatDate(paymentInfo.paidAt) },
          { label: "Billed to", value: paymentInfo.email },
          { label: "Card", value: paymentInfo.last4 && `•••• ${paymentInfo.last4}` },
          { label: "Transaction ID", value: paymentInfo.transactionId },
        ]}
      />

      <DocumentSection title="Items">
        <InvoiceLinesTable
          lines={getPriceLines(order.serviceDetails)}
          formatAmount={formatAmount}
        />
      </DocumentSection>

      <InvoiceTotals payment={paymentInfo} formatAmount={formatAmount} />

      {paymentInfo.refundedAt && (
        <p className="border border-strong px-3 py-2 font-semibold break-inside-avoid">
          Refunded on {formatDate(paymentInfo.refundedAt)}
          {paymentInfo.refundId && (
            <span className="font-normal wrap-anywhere"> · Refund ID {paymentInfo.refundId}</span>
          )}
        </p>
      )}
    </>
  );
}
