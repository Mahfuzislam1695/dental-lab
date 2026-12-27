import { cn } from "@/lib/utils";

interface BillingSectionProps {
  title: string;
  /** Renders the section as a bordered card. */
  card?: boolean;
  children: React.ReactNode;
}

/** A titled block of the billing page. */
export function BillingSection({ title, card = false, children }: BillingSectionProps) {
  return (
    <section
      className={cn("text-left", card ? "rounded-xl border border-rule bg-tile p-4" : "mt-8")}
    >
      <h2 className="mb-3 font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}
