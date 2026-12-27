import Link from "next/link";

import { SECTION_LINKS, SIGN_IN_HREF, SIGN_UP_HREF } from "../content";
import { BrandMark } from "./brand-mark";
import { primaryLinkClass, quietLinkClass } from "./landing-buttons";
import { ScrollHeader } from "./scroll-header";

/** Top bar: brand, links to the page sections and the sign-in and sign-up actions. */
export function SiteHeader() {
  return (
    <ScrollHeader>
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <BrandMark />
        <nav aria-label="Main" className="flex items-center gap-8">
          <ul className="flex items-center gap-7 text-sm font-medium text-ink-soft max-lg:hidden">
            {SECTION_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="transition-colors hover:text-brand-fg">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <Link href={SIGN_IN_HREF} className={quietLinkClass}>
              Sign in
            </Link>
            <Link href={SIGN_UP_HREF} className={primaryLinkClass}>
              Get started
            </Link>
          </div>
        </nav>
      </div>
    </ScrollHeader>
  );
}
