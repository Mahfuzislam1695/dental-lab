"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

import { SolidButton } from "@/components/shared/solid-button";

/** Screen-only controls above a printable document. */
export function PrintToolbar({ orderId }: { orderId: number }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
      <Link
        href={`/order/${orderId}`}
        className="inline-flex items-center gap-1 font-medium text-brand-solid-fg hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to order
      </Link>
      <SolidButton onClick={() => window.print()} className="max-md:mt-0">
        <Printer aria-hidden className="size-5" />
        Print / Save as PDF
      </SolidButton>
    </div>
  );
}
