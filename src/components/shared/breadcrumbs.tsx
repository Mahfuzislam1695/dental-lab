import { Fragment } from "react";
import Link from "next/link";
import { Dot } from "lucide-react";

export interface Crumb {
  label: string;
  /** Omitted for the current page. */
  href?: string;
}

/** Dot-separated trail shown under page headings. Stacks on small screens. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-2 max-md:flex-col max-md:items-start">
        {items.map(({ label, href }, index) => (
          <Fragment key={label}>
            {index > 0 && (
              <li aria-hidden className="max-md:hidden">
                <Dot className="size-6" />
              </li>
            )}
            <li>
              {href ? (
                <Link href={href} className="text-[#443c3b] dark:text-ink-soft hover:underline">
                  {label}
                </Link>
              ) : (
                <span aria-current="page">{label}</span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
