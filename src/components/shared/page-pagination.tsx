import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

interface PagePaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}

/** Page numbers to show: first, last, the current page and its neighbours. */
function getPageItems(page: number, pageCount: number): (number | "gap")[] {
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1).filter(
    (candidate) => candidate === 1 || candidate === pageCount || Math.abs(candidate - page) <= 1
  );
  return pages.flatMap((candidate, index) => {
    const previous = pages[index - 1];
    return previous !== undefined && candidate - previous > 1
      ? ["gap" as const, candidate]
      : [candidate];
  });
}

const itemClass =
  "inline-flex size-8 items-center justify-center rounded-full text-sm transition-colors hover:bg-strong/5 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent";

/** Numbered pager for card grids. */
export function PagePagination({ page, pageCount, onPageChange }: PagePaginationProps) {
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1">
      <button
        type="button"
        aria-label="Go to previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={itemClass}
      >
        <ChevronLeft className="size-5" />
      </button>
      {getPageItems(page, pageCount).map((item, index) =>
        item === "gap" ? (
          // A gap sits between two fixed neighbours, so its position is a stable key.
          <span key={`gap-${index}`} aria-hidden className="px-1">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-label={`Go to page ${item}`}
            aria-current={item === page ? "page" : undefined}
            onClick={() => onPageChange(item)}
            className={cn(itemClass, item === page && "bg-strong/10")}
          >
            {item}
          </button>
        )
      )}
      <button
        type="button"
        aria-label="Go to next page"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
        className={itemClass}
      >
        <ChevronRight className="size-5" />
      </button>
    </nav>
  );
}
