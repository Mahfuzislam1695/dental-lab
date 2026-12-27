import Link from "next/link";
import { Plus } from "lucide-react";

/** Link button in a page heading that leads to a "new record" form, e.g. "Add new lab". */
export function AddLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-brand-solid py-2 pr-4 pl-3 text-sm font-semibold text-white shadow-paper transition-colors hover:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-solid-fg"
    >
      <Plus aria-hidden className="size-4" />
      {children}
    </Link>
  );
}
