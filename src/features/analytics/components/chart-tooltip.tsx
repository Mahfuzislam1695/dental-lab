interface ChartTooltipProps {
  /** The hovered category, e.g. `July 2026`. */
  title: string;
  /** The formatted value. */
  value: string;
  /** What the value measures, e.g. `Orders`. */
  seriesName: string;
  /** CSS colour of the hovered mark. */
  color: string;
}

/** Tooltip body of a chart: the category, then the value keyed with the mark's colour. */
export function ChartTooltip({ title, value, seriesName, color }: ChartTooltipProps) {
  return (
    <div className="rounded-lg border border-rule bg-surface px-3 py-2 text-xs shadow-paper">
      <p className="mb-1 text-muted-foreground">{title}</p>
      <p className="flex items-center gap-2">
        <span
          aria-hidden
          className="h-0.5 w-3 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
        />
        <span className="font-semibold text-ink">{value}</span>
        <span className="text-muted-foreground">{seriesName}</span>
      </p>
    </div>
  );
}
