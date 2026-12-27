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
    <section className={cn("rounded-lg border border-card-line p-4 text-left", className)}>
      {title && <h3 className="mb-2 font-medium">{title}</h3>}
      {children}
    </section>
  );
}
