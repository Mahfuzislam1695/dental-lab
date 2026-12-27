"use client";

import Image from "next/image";
import Link from "next/link";

import { PageCard } from "@/components/shared/page-card";
import { SolidButton, solidButtonClass } from "@/components/shared/solid-button";

import { useOrderWizardStore, type PlacedOrder } from "../store";
import { WizardSteps } from "./wizard-steps";

/** Final step: confirms the order and offers to review it or start another. */
export function OrderSuccess({ order }: { order: PlacedOrder }) {
  const reset = useOrderWizardStore((state) => state.reset);

  return (
    <PageCard className="flex flex-col items-center justify-center">
      <div className="mb-8">
        <WizardSteps current={2} />
      </div>
      <Image src="/assets/happy.png" alt="" width={192} height={192} className="mb-8 h-48 w-auto" />
      <h1 className="text-4xl font-semibold tracking-tight text-ink">Perfect!</h1>
      <p className="text-center text-lg font-semibold">Your order has been placed successfully</p>
      <p className="mt-2 text-lg font-medium text-ink-soft">
        Your order number is <span className="font-mono text-ink">#{order.orderId}</span>
      </p>
      <p className="mt-2 text-sm break-all text-label">Transaction id: {order.transactionId}</p>
      <div className="mt-8 flex flex-row-reverse gap-4">
        <SolidButton onClick={reset}>Add new order</SolidButton>
        <Link href={`/order/${order.orderId}`} className={solidButtonClass("outline")}>
          Review order
        </Link>
      </div>
    </PageCard>
  );
}
