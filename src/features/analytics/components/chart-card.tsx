import { useId } from "react";

import { PageCard } from "@/components/shared/page-card";
import { EmptyState } from "@/components/shared/states";

interface ChartCardProps {
  title: string;
  /** One line under the title saying what is counted. */
  description: string;
  /** Shows the empty state instead of the chart. */
  isEmpty: boolean;
  emptyTitle: string;
  children: React.ReactNode;
}

/** White card holding one chart under its heading, or an empty state when there is no data. */
export function ChartCard({ title, description, isEmpty, emptyTitle, children }: ChartCardProps) {
  const headingId = useId();

  return (
    <PageCard className="mt-0 min-h-0 min-w-0" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-base font-bold">
        {title}
      </h2>
      <p className="mb-4 text-sm text-muted-foreground">{description}</p>
      {isEmpty ? <EmptyState title={emptyTitle} /> : children}
    </PageCard>
  );
}
