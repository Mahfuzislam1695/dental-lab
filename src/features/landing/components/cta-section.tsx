import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { SIGN_IN_HREF, SIGN_UP_HREF } from "../content";
import { accentLinkClass } from "./landing-buttons";

/** Closing call to action that sends visitors to sign-up. */
export function CtaSection() {
  return (
    <section aria-labelledby="cta-heading" className="mx-auto max-w-6xl px-6 py-24">
      <div className="flex flex-wrap items-end justify-between gap-8 border-t border-white/10 pt-12 text-white">
        <div className="max-w-xl">
          <h2 id="cta-heading" className="text-4xl font-semibold tracking-tight max-sm:text-3xl">
            Move your lab orders online
          </h2>
          <p className="mt-4 text-lg text-nav-muted">
            Create an account for your lab, pick a plan and place or receive your first order.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <Link href={SIGN_UP_HREF} className={accentLinkClass}>
            Get started <ArrowRight aria-hidden className="size-4" />
          </Link>
          <Link
            href={SIGN_IN_HREF}
            className="text-sm font-medium underline underline-offset-4 hover:no-underline"
          >
            I already have an account
          </Link>
        </div>
      </div>
    </section>
  );
}
