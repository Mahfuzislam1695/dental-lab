import Image from "next/image";
import Link from "next/link";

import { siteConfig } from "@/config/site";

import { SECTION_IDS, SIGN_UP_HREF } from "../content";

export function HeroSection() {
  return (
    <section aria-labelledby="hero-heading" className="bg-[#6f42c1] text-white">
      <div className="container mx-auto mt-12 flex items-center justify-between gap-8 px-6 py-20 max-md:flex-col max-md:items-start">
        <div className="max-w-xl">
          <h1 id="hero-heading" className="mb-6 text-5xl leading-tight font-bold max-sm:text-4xl">
            {siteConfig.tagline}
          </h1>
          <p className="mb-8 text-lg">
            {siteConfig.name} connects client labs with service labs. Send a digital prescription
            with files and 3D scans, pay by card, chat on the order and follow it until the work is
            delivered.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={SIGN_UP_HREF}
              className="rounded-lg bg-blue-600 px-4 py-2 font-medium hover:bg-blue-700"
            >
              Get started
            </Link>
            <a
              href={`#${SECTION_IDS.howItWorks}`}
              className="rounded-lg border border-white px-4 py-2 font-medium hover:bg-white hover:text-[#6f42c1]"
            >
              See how it works
            </a>
          </div>
        </div>
        <div className="w-full max-w-lg">
          <Image
            src="/assets/dentalLab.jpg"
            alt="Dental technicians working on a denture model mounted in an articulator"
            width={600}
            height={400}
            sizes="(min-width: 768px) 512px, 100vw"
            preload
            className="aspect-600/400 w-full rounded-lg object-cover shadow-xl"
          />
        </div>
      </div>
    </section>
  );
}
