"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Rectangle,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type TooltipContentProps,
} from "recharts";

import { formatCount } from "../format";
import { ChartDataTable } from "./chart-data-table";
import { ChartTooltip } from "./chart-tooltip";

/** One bar of a chart. */
export interface ChartDatum {
  /** Unique within the chart. */
  key: string;
  /** Text of the axis tick. */
  label: string;
  /** Full name for the tooltip and the table; defaults to `label`. */
  name?: string;
  value: number;
}

interface CategoryBarChartProps {
  data: ChartDatum[];
  /** `columns` puts the categories on the x axis (time), `bars` lists them top to bottom. */
  orientation: "columns" | "bars";
  /** Column heading of the categories in the table, e.g. `Month`. */
  categoryHeading: string;
  /** What the values measure, e.g. `Orders`. */
  valueHeading: string;
  /** Accessible name of the chart and caption of its table. */
  summary: string;
  /** Formats a value for the tooltip, the bar labels and the table. */
  formatValue?: (value: number) => string;
  /** Formats a tick of the value axis; defaults to `formatValue`. */
  formatTick?: (value: number) => string;
}

const SERIES_COLOR = "var(--color-chart-series)";
const GRID_COLOR = "var(--color-grid-line)";
const VALUE_COLOR = "var(--color-ink)";
const TICK = { fill: "var(--muted-foreground)", fontSize: 12 };
const AXIS_LINE = { stroke: GRID_COLOR };
const CURSOR = { fill: "var(--color-app)" };

const MAX_BAR_SIZE = 24;
const COLUMNS_HEIGHT = 260;
/** Columns carry their value on top only while there are few of them. */
const MAX_LABELLED_COLUMNS = 6;
const BAR_ROW_HEIGHT = 40;
const CATEGORY_AXIS_WIDTH = 120;
const MAX_TICK_CHARS = 16;

const truncate = (text: string): string =>
  text.length > MAX_TICK_CHARS ? `${text.slice(0, MAX_TICK_CHARS - 1)}…` : text;

/**
 * A single-series bar chart over named categories, with a tooltip on hover
 * and keyboard focus and the same data as a table for screen readers.
 */
export function CategoryBarChart({
  data,
  orientation,
  categoryHeading,
  valueHeading,
  summary,
  formatValue = formatCount,
  formatTick = formatValue,
}: CategoryBarChartProps) {
  const byKey = new Map(data.map((datum) => [datum.key, datum]));
  const tickLabel = (key: string) => truncate(byKey.get(key)?.label ?? key);

  const renderBar = (props: BarShapeProps) => (
    <Rectangle {...props} fill={SERIES_COLOR} fillOpacity={props.isActive ? 0.8 : 1} />
  );

  const renderTooltip = ({ active, label }: TooltipContentProps) => {
    const datum = active ? byKey.get(String(label)) : undefined;
    if (!datum) return null;
    return (
      <ChartTooltip
        title={datum.name ?? datum.label}
        value={formatValue(datum.value)}
        seriesName={valueHeading}
        color={SERIES_COLOR}
      />
    );
  };

  return (
    <>
      {orientation === "columns" ? (
        <BarChart
          responsive
          data={data}
          aria-label={summary}
          style={{ width: "100%", height: COLUMNS_HEIGHT }}
          margin={{ top: 20, right: 8, bottom: 0, left: 0 }}
        >
          <CartesianGrid vertical={false} stroke={GRID_COLOR} />
          <XAxis
            dataKey="key"
            tickFormatter={tickLabel}
            tick={TICK}
            tickLine={false}
            axisLine={AXIS_LINE}
            interval={0}
          />
          <YAxis
            width="auto"
            tickFormatter={formatTick}
            tick={TICK}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip content={renderTooltip} cursor={CURSOR} />
          <Bar
            dataKey="value"
            name={valueHeading}
            maxBarSize={MAX_BAR_SIZE}
            radius={[4, 4, 0, 0]}
            shape={renderBar}
            activeBar={renderBar}
          >
            {data.length <= MAX_LABELLED_COLUMNS && (
              <LabelList
                dataKey="value"
                position="top"
                formatter={(value) =>
                  typeof value === "number" && value > 0 ? formatTick(value) : ""
                }
                fill={VALUE_COLOR}
                fontSize={12}
              />
            )}
          </Bar>
        </BarChart>
      ) : (
        <BarChart
          responsive
          layout="vertical"
          data={data}
          aria-label={summary}
          style={{ width: "100%", height: data.length * BAR_ROW_HEIGHT }}
          margin={{ top: 0, right: 48, bottom: 0, left: 0 }}
        >
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="key"
            width={CATEGORY_AXIS_WIDTH}
            tickFormatter={tickLabel}
            tick={TICK}
            tickLine={false}
            axisLine={AXIS_LINE}
            interval={0}
          />
          <Tooltip content={renderTooltip} cursor={CURSOR} />
          <Bar
            dataKey="value"
            name={valueHeading}
            maxBarSize={MAX_BAR_SIZE}
            radius={[0, 4, 4, 0]}
            shape={renderBar}
            activeBar={renderBar}
          >
            <LabelList
              dataKey="value"
              position="right"
              formatter={(value) => (typeof value === "number" ? formatValue(value) : value)}
              fill={VALUE_COLOR}
              fontSize={12}
            />
          </Bar>
        </BarChart>
      )}
      <ChartDataTable
        caption={summary}
        categoryHeading={categoryHeading}
        valueHeading={valueHeading}
        rows={data.map((datum) => ({
          key: datum.key,
          name: datum.name ?? datum.label,
          value: formatValue(datum.value),
        }))}
      />
    </>
  );
}
