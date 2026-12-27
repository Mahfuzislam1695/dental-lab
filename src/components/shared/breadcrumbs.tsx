import { Fragment } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface Crumb {
  label: string;
  /** Omitted for the current page. */
  href?: string;
}

/** Trail of links shown under page headings. Wraps on small screens. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-label">
        {items.map(({ label, href }, index) => (
          <Fragment key={label}>
            {index > 0 && (
              <li aria-hidden>
                <ChevronRight className="size-4" />
              </li>
            )}
            <li>
              {href ? (
                <Link href={href} className="text-label hover:text-brand-fg hover:underline">
                  {label}
                </Link>
              ) : (
                <span aria-current="page" className="font-medium text-ink">
                  {label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
