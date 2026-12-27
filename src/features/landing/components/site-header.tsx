import Link from "next/link";

import { SECTION_LINKS, SIGN_IN_HREF, SIGN_UP_HREF } from "../content";
import { BrandMark } from "./brand-mark";
import { ScrollHeader } from "./scroll-header";

const actionClass = "rounded-lg border border-plum px-3 py-2 text-sm font-medium sm:px-4";

/** Top bar: brand, links to the page sections and the sign-in and sign-up actions. */
export function SiteHeader() {
  return (
    <ScrollHeader>
      <div className="container flex h-20 w-full items-center justify-between gap-4 px-4 py-2">
        <BrandMark />
        <nav aria-label="Main" className="flex items-center gap-6">
          <ul className="flex items-center gap-6 text-sm font-medium text-[#272727] dark:text-foreground uppercase max-lg:hidden">
            {SECTION_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="hover:text-plum-fg">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <Link
              href={SIGN_IN_HREF}
              className={`${actionClass} bg-surface text-plum-fg hover:bg-plum hover:text-white`}
            >
              Sign in
            </Link>
            <Link
              href={SIGN_UP_HREF}
              className={`${actionClass} bg-plum text-white hover:bg-plum-hover`}
            >
              Get started
            </Link>
          </div>
        </nav>
      </div>
    </ScrollHeader>
  );
}
