import { useId } from "react";

import { EmptyState } from "@/components/shared/states";

interface ChartCardProps {
  title: string;
  /** One line under the title saying what is counted. */
  description: string;
  /** The figure the chart adds up to, shown beside the title, e.g. `21 orders`. */
  total?: string;
  /** Shows the empty state instead of the chart. */
  isEmpty: boolean;
  emptyTitle: string;
  children: React.ReactNode;
}

/** Card holding one chart under its heading, or an empty state when there is no data. */
export function ChartCard({
  title,
  description,
  total,
  isEmpty,
  emptyTitle,
  children,
}: ChartCardProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="min-w-0 rounded-2xl border border-rule bg-surface p-6 text-left shadow-paper max-sm:p-4"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id={headingId} className="text-lg font-semibold text-ink">
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-label">{description}</p>
        </div>
        {total && !isEmpty && (
          <p className="shrink-0 font-heading text-2xl font-semibold text-ink tabular-nums">
            {total}
          </p>
        )}
      </div>
      {isEmpty ? <EmptyState title={emptyTitle} /> : children}
    </section>
  );
}
