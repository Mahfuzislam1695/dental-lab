import type { PaymentInfo } from "@/types/order";

interface InvoiceTotalsProps {
  payment: Pick<PaymentInfo, "subtotal" | "rushFee" | "amount">;
  formatAmount: (cents: number) => string;
}

/** Subtotal, surcharges and the amount charged, right-aligned under the lines. */
export function InvoiceTotals({ payment, formatAmount }: InvoiceTotalsProps) {
  return (
    <dl className="ml-auto grid w-64 max-w-full grid-cols-[1fr_auto] gap-x-6 gap-y-1 break-inside-avoid tabular-nums">
      <dt>Subtotal</dt>
      <dd className="text-right">{formatAmount(payment.subtotal)}</dd>
      {payment.rushFee > 0 && (
        <>
          <dt>Rush fee</dt>
          <dd className="text-right">{formatAmount(payment.rushFee)}</dd>
        </>
      )}
      <dt className="border-t-2 border-strong pt-1 text-base font-bold">Total</dt>
      <dd className="border-t-2 border-strong pt-1 text-right text-base font-bold">
        {formatAmount(payment.amount)}
      </dd>
    </dl>
  );
}
