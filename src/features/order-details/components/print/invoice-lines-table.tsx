import type { PriceLine } from "@/features/orders/pricing";

interface InvoiceLinesTableProps {
  lines: PriceLine[];
  /** Formats an amount in cents in the currency of the invoice. */
  formatAmount: (cents: number) => string;
}

const cellClass = "border-b border-strong/40 px-2 py-1.5 align-top";
const amountClass = `${cellClass} text-right whitespace-nowrap tabular-nums`;

/** The billed products, one row each. */
export function InvoiceLinesTable({ lines, formatAmount }: InvoiceLinesTableProps) {
  return (
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="border-b-2 border-strong">
          <th scope="col" className={`${cellClass} font-semibold`}>
            Product
          </th>
          <th scope="col" className={`${amountClass} font-semibold`}>
            Quantity
          </th>
          <th scope="col" className={`${amountClass} font-semibold`}>
            Unit price
          </th>
          <th scope="col" className={`${amountClass} font-semibold`}>
            Line total
          </th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line) => (
          <tr key={line.productId} className="break-inside-avoid">
            <td className={`${cellClass} wrap-anywhere`}>{line.productName}</td>
            <td className={amountClass}>{line.quantity}</td>
            <td className={amountClass}>{formatAmount(line.unitPrice)}</td>
            <td className={amountClass}>{formatAmount(line.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
