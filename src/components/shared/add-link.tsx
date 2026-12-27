import Link from "next/link";

/** Small sky-blue link button in a page heading, e.g. "Add new lab". */
export function AddLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="w-fit rounded-lg bg-azure px-4 py-1 text-white transition-colors hover:bg-azure-hover"
    >
      {children}
    </Link>
  );
}
