import Link from "next/link";

import { SIGN_IN_HREF, SIGN_UP_HREF } from "../content";
import { BrandMark } from "./brand-mark";
import { primaryLinkClass, quietLinkClass } from "./landing-buttons";
import { SiteFooter } from "./site-footer";

interface PublicPageShellProps {
  title: string;
  /** One line under the title. */
  lead?: string;
  children: React.ReactNode;
}

/** Frame of the public pages besides the landing page: brand bar, a text column, the footer. */
export function PublicPageShell({ title, lead, children }: PublicPageShellProps) {
  return (
    <div className="flex min-h-screen flex-col text-ink">
      <header className="border-b border-rule bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
          <BrandMark />
          <nav aria-label="Account" className="flex items-center gap-2">
            <Link href={SIGN_IN_HREF} className={quietLinkClass}>
              Sign in
            </Link>
            <Link href={SIGN_UP_HREF} className={primaryLinkClass}>
              Get started
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">{title}</h1>
        {lead && <p className="mt-3 text-lg text-label">{lead}</p>}
        <div className="mt-8 rounded-2xl border border-rule bg-surface p-8 shadow-paper max-sm:p-5">
          {children}
        </div>
      </main>
      <SiteFooter onLandingPage={false} />
    </div>
  );
}
