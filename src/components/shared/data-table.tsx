"use client";

import { useState } from "react";
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  SearchX,
} from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/** Features every table in the app uses: click-to-sort headers and paging. */
const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
});

export type AppTableFeatures = typeof features;

export type DataTableColumn<TData extends RowData> = ColumnDef<AppTableFeatures, TData>;

/** Column helper bound to the app's table features. */
export function createColumns<TData extends RowData>() {
  return createColumnHelper<AppTableFeatures, TData>();
}

const PAGE_SIZES = [10, 25, 50];

/** Elements that act on a click themselves, so the row must not navigate as well. */
const INTERACTIVE = "a, button, input, select, textarea, label";

interface DataTableProps<TData extends RowData> {
  columns: DataTableColumn<TData>[];
  data: TData[];
  /** Accessible name of the table. */
  label: string;
  /** Text shown when there are no rows. */
  emptyMessage?: string;
  /** Where a click anywhere on a row leads. The row's own link stays the keyboard route. */
  getRowHref?: (row: TData) => string;
}

const pagerButton =
  "inline-flex size-9 items-center justify-center rounded-full text-action-hover transition-colors hover:bg-action-hover/10 focus-visible:outline-2 focus-visible:outline-action-hover disabled:cursor-default disabled:text-foreground/25 disabled:hover:bg-transparent";

export function DataTable<TData extends RowData>({
  columns,
  data,
  label,
  emptyMessage = "No records found.",
  getRowHref,
}: DataTableProps<TData>) {
  const router = useRouter();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZES[0],
  });

  const table = useTable({
    features,
    data,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  });

  const rows = table.getRowModel().rows;
  const pageCount = Math.max(1, table.getPageCount());
  const pageNumber = pagination.pageIndex + 1;
  const firstRow = data.length === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const lastRow = Math.min(data.length, firstRow + rows.length - 1);

  const goToPage = (page: number) => {
    table.setPageIndex(Math.min(Math.max(page, 1), pageCount) - 1);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-rule bg-surface">
      <Table aria-label={label} className="min-w-162.5 text-sm">
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="bg-tile hover:bg-tile">
              {headerGroup.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                return (
                  <TableHead
                    key={header.id}
                    aria-sort={
                      sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined
                    }
                    className="h-auto px-4 py-2.5 text-xs font-semibold tracking-wider text-label uppercase"
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 font-semibold tracking-wider uppercase hover:text-ink"
                      >
                        <table.FlexRender header={header} />
                        {sorted === "asc" ? (
                          <ArrowUp aria-hidden className="size-3.5 text-brand-fg" />
                        ) : sorted === "desc" ? (
                          <ArrowDown aria-hidden className="size-3.5 text-brand-fg" />
                        ) : (
                          <ArrowUpDown aria-hidden className="size-3.5 opacity-50" />
                        )}
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.length > 0 ? (
            rows.map((row) => (
              <TableRow
                key={row.id}
                className={getRowHref ? "cursor-pointer" : undefined}
                onClick={
                  getRowHref
                    ? (event) => {
                        if ((event.target as Element).closest(INTERACTIVE)) return;
                        router.push(getRowHref(row.original));
                      }
                    : undefined
                }
              >
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id} className="px-4 py-2.5">
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={columns.length}
                className="h-32 text-center text-muted-foreground"
              >
                <SearchX aria-hidden className="mx-auto mb-2 size-7 text-hint" />
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-rule px-4 py-2 print:hidden">
        <p className="text-sm text-label" aria-live="polite">
          {data.length === 0 ? (
            "Nothing to show"
          ) : (
            <>
              Showing{" "}
              <span className="font-medium text-ink tabular-nums">
                {firstRow}–{lastRow}
              </span>{" "}
              of <span className="font-medium text-ink tabular-nums">{data.length}</span>
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {data.length > PAGE_SIZES[0] && (
            <label className="flex items-center gap-2 text-sm text-label">
              Rows per page
              <select
                value={pagination.pageSize}
                onChange={(event) => table.setPageSize(Number(event.target.value))}
                className="rounded-md border border-input bg-surface px-1.5 py-0.5 text-ink"
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          )}
          {pageCount > 1 && (
            <label className="flex items-center gap-2 text-sm text-label">
              Go to Page:
              <input
                type="number"
                min={1}
                max={pageCount}
                value={pageNumber}
                onChange={(event) => goToPage(Number(event.target.value) || 1)}
                className="w-12 rounded-md border border-input bg-surface px-1.5 py-0.5 text-ink tabular-nums"
              />
            </label>
          )}
        </div>
        {pageCount > 1 && (
          <div className="flex items-center">
            <button
              type="button"
              aria-label="First page"
              onClick={() => table.firstPage()}
              disabled={!table.getCanPreviousPage()}
              className={pagerButton}
            >
              <ChevronsLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Previous page"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className={pagerButton}
            >
              <ChevronLeft className="size-5" />
            </button>
            <span aria-live="polite" className="mx-2 font-mono text-sm font-medium text-ink">
              <span className="sr-only">Page </span>
              {pageNumber} / {pageCount}
            </span>
            <button
              type="button"
              aria-label="Next page"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className={pagerButton}
            >
              <ChevronRight className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Last page"
              onClick={() => table.lastPage()}
              disabled={!table.getCanNextPage()}
              className={pagerButton}
            >
              <ChevronsRight className="size-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
