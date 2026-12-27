"use client";

import Image from "next/image";
import Link from "next/link";

import { PageCard } from "@/components/shared/page-card";
import { SolidButton, solidButtonClass } from "@/components/shared/solid-button";

import { useOrderWizardStore, type PlacedOrder } from "../store";

/** Final step: confirms the order and offers to review it or start another. */
export function OrderSuccess({ order }: { order: PlacedOrder }) {
  const reset = useOrderWizardStore((state) => state.reset);

  return (
    <PageCard className="flex flex-col items-center justify-center">
      <Image src="/assets/happy.png" alt="" width={192} height={192} className="mb-8 h-48 w-auto" />
      <h1 className="text-[32px] font-bold">Perfect!</h1>
      <p className="text-center text-lg font-semibold">Your order has been placed successfully</p>
      <p className="mt-2 text-lg font-medium text-[#545454] dark:text-ink-soft">
        Your order number is #{order.orderId}
      </p>
      <p className="mt-2 text-lg font-medium break-all text-[#545454] dark:text-ink-soft">
        Transaction id: {order.transactionId}
      </p>
      <div className="mt-8 flex flex-row-reverse gap-4">
        <SolidButton onClick={reset}>Add new order</SolidButton>
        <Link href={`/order/${order.orderId}`} className={solidButtonClass("outline")}>
          Review order
        </Link>
      </div>
    </PageCard>
  );
}
