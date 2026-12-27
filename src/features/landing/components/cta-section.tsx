import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { SIGN_IN_HREF, SIGN_UP_HREF } from "../content";

/** Closing call to action that sends visitors to sign-up. */
export function CtaSection() {
  return (
    <section aria-labelledby="cta-heading" className="container mx-auto px-4 pt-4 pb-16">
      <div className="flex flex-col items-center text-center text-white">
        <h2 id="cta-heading" className="text-4xl font-bold max-sm:text-3xl">
          Move your lab orders online
        </h2>
        <p className="mt-4 mb-8 max-w-2xl">
          Create an account for your lab, pick a plan and place or receive your first order.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href={SIGN_UP_HREF}
            className="flex rounded-lg bg-white px-4 py-2 text-[#6e44ff] hover:bg-[#f3f4f6]"
          >
            Get started <ArrowRight aria-hidden className="ml-2" />
          </Link>
          <Link href={SIGN_IN_HREF} className="underline underline-offset-4 hover:no-underline">
            I already have an account
          </Link>
        </div>
      </div>
    </section>
  );
}
