import Image from "next/image";
import Link from "next/link";

import { siteConfig } from "@/config/site";

/** Logo and product name, linking to the top of the landing page. */
export function BrandMark() {
  return (
    <Link
      href="/home"
      className="flex items-center gap-2 font-heading text-xl font-semibold tracking-tight text-ink"
    >
      <Image src="/assets/tooth.png" alt="" width={32} height={32} className="size-8" />
      {siteConfig.name}
    </Link>
  );
}
