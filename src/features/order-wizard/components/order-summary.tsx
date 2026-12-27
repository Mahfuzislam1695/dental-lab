import { CalendarClock, Check, Circle, Paperclip } from "lucide-react";

import type { OrderQuote } from "@/features/orders/pricing";
import { formatDateKey, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface SummaryCheck {
  label: string;
  done: boolean;
}

interface OrderSummaryProps {
  quote: OrderQuote;
  currency: string;
  /** What the order still needs before it can be paid. */
  checks: SummaryCheck[];
  fileCount: number;
  /** First day the work can be due, `yyyy-MM-dd`. */
  earliestDueDate: string;
  turnaroundDays: number;
  children: React.ReactNode;
}

/**
 * The panel beside the order form: what has been filled in, what is still
 * missing, and the price as it stands. Its children are the form's buttons.
 */
export function OrderSummary({
  quote,
  currency,
  checks,
  fileCount,
  earliestDueDate,
  turnaroundDays,
  children,
}: OrderSummaryProps) {
  const money = (cents: number) => formatMoney(cents, currency);
  const missing = checks.filter((check) => !check.done).length;

  return (
    <aside
      aria-label="Order summary"
      className="rounded-2xl border border-rule bg-surface p-6 text-left shadow-paper-raised xl:sticky xl:top-20"
    >
      <h2 className="text-lg font-semibold text-ink">Order summary</h2>
      <p className="mt-1 text-sm text-label" aria-live="polite">
        {missing === 0
          ? "Everything needed is filled in."
          : `${missing} ${missing === 1 ? "thing is" : "things are"} still missing.`}
      </p>

      <ul className="mt-4 flex flex-col gap-2">
        {checks.map(({ label, done }) => (
          <li key={label} className="flex items-center gap-2.5 text-sm">
            {done ? (
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                <Check aria-hidden className="size-3.5" />
              </span>
            ) : (
              <Circle aria-hidden className="size-5 shrink-0 text-hint" />
            )}
            <span className={cn(done ? "text-ink" : "text-label")}>
              {label}
              <span className="sr-only">{done ? ": done" : ": missing"}</span>
            </span>
          </li>
        ))}
      </ul>

      <dl className="mt-5 border-t border-rule pt-4 text-sm">
        {quote.lines.length === 0 ? (
          <p className="text-label">Services you add appear here with their price.</p>
        ) : (
          quote.lines.map((line) => (
            <div key={line.productId} className="flex items-baseline justify-between gap-3 py-1">
              <dt className="min-w-0 text-ink-soft">
                {line.productName}{" "}
                <span className="font-mono text-xs text-label">× {line.quantity}</span>
              </dt>
              <dd className="font-mono text-ink tabular-nums">{money(line.total)}</dd>
            </div>
          ))
        )}
        {quote.rushFee > 0 && (
          <div className="flex items-baseline justify-between gap-3 py-1">
            <dt className="text-ink-soft">Rush fee</dt>
            <dd className="font-mono text-ink tabular-nums">{money(quote.rushFee)}</dd>
          </div>
        )}
        <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-rule pt-3">
          <dt className="font-semibold text-ink">Total</dt>
          <dd className="font-heading text-3xl font-semibold text-ink tabular-nums">
            {money(quote.total)}
          </dd>
        </div>
      </dl>

      <ul className="mt-4 flex flex-col gap-1.5 rounded-xl bg-tile p-3 text-sm text-ink-soft">
        <li className="flex items-start gap-2">
          <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-fg" />
          <span>
            {turnaroundDays} working days needed. Earliest due date:{" "}
            <span className="font-medium text-ink">{formatDateKey(earliestDueDate)}</span>
          </span>
        </li>
        <li className="flex items-center gap-2">
          <Paperclip aria-hidden className="size-4 shrink-0 text-brand-fg" />
          {fileCount === 0
            ? "No files attached yet"
            : `${fileCount} ${fileCount === 1 ? "file" : "files"} attached`}
        </li>
      </ul>

      <div className="mt-5 flex flex-col gap-2 [&>*]:mt-0! [&>*]:w-full">{children}</div>
    </aside>
  );
}
