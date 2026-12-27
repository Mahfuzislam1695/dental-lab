import { cn } from "@/lib/utils";

interface BillingSectionProps {
  title: string;
  /** Renders the section as a card. */
  card?: boolean;
  /** Short context shown at the right of the title, e.g. `3 invoices`. */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** A titled block of the billing page. */
export function BillingSection({
  title,
  card = false,
  aside,
  className,
  children,
}: BillingSectionProps) {
  return (
    <section
      className={cn(
        "text-left",
        card ? "rounded-2xl border border-rule bg-surface p-6 shadow-paper max-sm:p-4" : "mt-8",
        className
      )}
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className={cn("font-semibold text-ink", card && "text-lg")}>{title}</h2>
        {aside && <p className="text-sm text-label">{aside}</p>}
      </div>
      {children}
    </section>
  );
}
