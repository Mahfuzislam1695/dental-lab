import { cn } from "@/lib/utils";

interface DetailCardProps {
  /** Omitted for cards that only group other content. */
  title?: string;
  className?: string;
  children: React.ReactNode;
}

/** Bordered card holding one group of read-only order details. */
export function DetailCard({ title, className, children }: DetailCardProps) {
  return (
    <section
      className={cn("rounded-xl border border-card-line bg-surface p-5 text-left", className)}
    >
      {title && <h3 className="mb-3 text-base font-semibold text-ink">{title}</h3>}
      {children}
    </section>
  );
}
