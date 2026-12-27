import Link from "next/link";

import { SIGN_IN_HREF, SIGN_UP_HREF } from "../content";
import { BrandMark } from "./brand-mark";
import { SiteFooter } from "./site-footer";

const actionClass = "rounded-lg border border-[#6f42c1] px-3 py-2 text-sm font-medium sm:px-4";

interface PublicPageShellProps {
  title: string;
  /** One line under the title. */
  lead?: string;
  children: React.ReactNode;
}

/** Frame of the public pages besides the landing page: brand bar, a text column, the footer. */
export function PublicPageShell({ title, lead, children }: PublicPageShellProps) {
  return (
    <div className="flex min-h-screen flex-col text-black">
      <header className="border-b border-gray-200 bg-white">
        <div className="container mx-auto flex h-20 w-full items-center justify-between gap-4 px-4 py-2">
          <BrandMark />
          <nav aria-label="Account" className="flex items-center gap-2">
            <Link
              href={SIGN_IN_HREF}
              className={`${actionClass} bg-white text-[#6f42c1] hover:bg-[#6f42c1] hover:text-white`}
            >
              Sign in
            </Link>
            <Link
              href={SIGN_UP_HREF}
              className={`${actionClass} bg-[#6f42c1] text-white hover:bg-[#5a32a3]`}
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
        {lead && <p className="mt-2 text-gray-600">{lead}</p>}
        <div className="mt-8">{children}</div>
      </main>
      <SiteFooter onLandingPage={false} />
    </div>
  );
}
