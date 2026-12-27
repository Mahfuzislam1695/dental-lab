import { Separator } from "@/components/ui/separator";
import { formatMoney } from "@/lib/format";
import type { Order } from "@/types/order";

import { getPayoutTotals } from "../payout";

interface PayoutSummaryProps {
  orders: Order[];
  currency: string;
}

/** The green "Payout Count" card: what the listed orders add up to. */
export function PayoutSummary({ orders, currency }: PayoutSummaryProps) {
  const { total, tenPercent, actualTotal } = getPayoutTotals(orders);

  return (
    <section
      aria-labelledby="payout-count-title"
      className="mt-4 rounded-xl bg-payout p-4 pb-6 text-strong shadow-paper-raised"
    >
      <h2 id="payout-count-title" className="mb-2 text-xl font-medium">
        Payout Count
      </h2>
      <Separator className="bg-strong/12" />
      <div aria-live="polite" className="mt-4 text-base">
        <p>Total Amount: {formatMoney(total, currency)}</p>
        <p>10% tax of: {formatMoney(tenPercent, currency)}</p>
        <p className="text-xl font-medium">Actual Total: {formatMoney(actualTotal, currency)}</p>
      </div>
    </section>
  );
}
