import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { siteConfig } from "@/config/site";

import { SECTION_IDS, SIGN_UP_HREF } from "../content";
import { accentLinkClass, ghostLinkClass } from "./landing-buttons";
import { TicketMock } from "./ticket-mock";

const FACTS = ["Digital prescriptions", "Files and 3D scans", "Card payments", "Order chat"];

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-linear-to-br from-[#082c2d] via-[#0b3b3c] to-[#0e6b68] text-white"
    >
      {/* A faint grid, like the ruled paper of a lab docket. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-size-[48px_48px]"
      />
      {/* Two soft lights: amber behind the ticket, teal low on the left. */}
      <div
        aria-hidden
        className="absolute top-10 right-[8%] size-112 rounded-full bg-wax/25 blur-[120px]"
      />
      <div
        aria-hidden
        className="absolute -bottom-40 -left-20 size-112 rounded-full bg-[#5fd0c6]/20 blur-[120px]"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 pt-36 pb-24 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="flex items-center gap-2 font-mono text-xs tracking-widest text-nav-muted uppercase">
            <span aria-hidden className="size-1.5 rounded-full bg-wax" />
            Client labs · Service labs · One order
          </p>
          <h1
            id="hero-heading"
            className="mt-5 text-6xl leading-[1.02] font-semibold tracking-tight text-balance max-sm:text-4xl"
          >
            {siteConfig.tagline}
          </h1>
          <p className="mt-4 font-heading text-2xl font-medium text-wax">
            From the first tooth picked to the accepted delivery.
          </p>
          <p className="mt-6 max-w-xl text-lg text-nav-muted">
            {siteConfig.name} connects client labs with service labs. Send a digital prescription
            with files and 3D scans, pay by card, chat on the order and follow it until the work is
            delivered.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={SIGN_UP_HREF} className={accentLinkClass}>
              Get started <ArrowRight aria-hidden className="size-4" />
            </Link>
            <a href={`#${SECTION_IDS.howItWorks}`} className={ghostLinkClass}>
              See how it works
            </a>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-6 font-mono text-xs tracking-wider text-nav-muted uppercase">
            {FACTS.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
        <div className="relative flex justify-center lg:justify-end">
          <div
            aria-hidden
            className="absolute -inset-6 rounded-[2rem] bg-white/5 ring-1 ring-white/10 max-lg:hidden lg:rotate-3"
          />
          <TicketMock className="relative lg:-rotate-2" />
        </div>
      </div>
    </section>
  );
}
