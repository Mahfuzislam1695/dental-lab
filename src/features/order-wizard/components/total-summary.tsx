import type { OrderQuote } from "@/features/orders/pricing";
import { formatMoney } from "@/lib/format";

interface TotalSummaryProps {
  quote: OrderQuote;
  currency: string;
}

/** Price per product times the number of teeth or arches, the rush fee, and the amount to pay. */
export function TotalSummary({ quote, currency }: TotalSummaryProps) {
  const money = (cents: number) => formatMoney(cents, currency);

  return (
    <dl className="text-sm font-medium">
      {quote.lines.map((line) => (
        <div key={line.productId} className="grid grid-cols-3 gap-4 py-1">
          <dt className="text-detail-label">{line.productName}</dt>
          <dd className="text-detail-label">
            {money(line.unitPrice)} × {line.quantity}
          </dd>
          <dd className="text-right text-ink-soft">{money(line.total)}</dd>
        </div>
      ))}
      {quote.rushFee > 0 && (
        <>
          <div className="mt-2 grid grid-cols-3 gap-4 border-t pt-2">
            <dt className="col-span-2 text-detail-label">Subtotal</dt>
            <dd className="text-right text-ink-soft">{money(quote.subtotal)}</dd>
          </div>
          <div className="grid grid-cols-3 gap-4 py-1">
            <dt className="col-span-2 text-detail-label">Rush fee</dt>
            <dd className="text-right text-ink-soft">{money(quote.rushFee)}</dd>
          </div>
        </>
      )}
      <div className="mt-2 grid grid-cols-3 gap-4 border-t pt-2">
        <dt className="col-span-2 text-detail-label">Total</dt>
        <dd className="text-right text-ink-soft">{money(quote.total)}</dd>
      </div>
    </dl>
  );
}
