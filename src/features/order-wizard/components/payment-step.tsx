"use client";

import { useMemo } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";

import { CardForm, type CardDetails } from "@/components/shared/card-form";
import { PageCard } from "@/components/shared/page-card";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { PRIORITY_LABELS, SHIPPING_METHOD_LABELS } from "@/features/orders/labels";
import { useSavedCardQuery } from "@/features/payments/queries";
import { useSettingsQuery } from "@/features/settings/queries";
import { isApiError } from "@/lib/api-error";
import { formatDateKey, formatMoney } from "@/lib/format";

import { buildOrderDraft } from "../draft";
import { useCheckoutMutation, useQuoteQuery } from "../queries";
import { useOrderWizardStore } from "../store";
import { TotalSummary } from "./total-summary";

/** What to tell the user when the order could not be placed, by the reason it failed. */
function describeCheckoutError(error: unknown): React.ReactNode {
  if (isApiError(error, "PLAN_LIMIT")) {
    return (
      <>
        Your plan&apos;s monthly order limit is reached.{" "}
        <Link href="/billing" className="underline">
          Upgrade the plan in Billing
        </Link>
      </>
    );
  }
  if (isApiError(error, "NO_CAPACITY")) {
    return "No service lab has capacity for another order right now. Please try again later.";
  }
  if (isApiError(error, "VALIDATION")) {
    return "The order is no longer valid. Go back and check the due date and services.";
  }
  return "Couldn't place the order. Please try again.";
}

/** Step two: the price breakdown and the card payment. */
export function PaymentStep() {
  const { form, files, services, crownBridge, implants } = useOrderWizardStore(
    useShallow((state) => ({
      form: state.form,
      files: state.files,
      services: state.services,
      crownBridge: state.crownBridge,
      implants: state.implants,
    }))
  );
  const backToForm = useOrderWizardStore((state) => state.backToForm);
  const completeOrder = useOrderWizardStore((state) => state.completeOrder);

  const draft = useMemo(
    () => buildOrderDraft({ form, files, services, crownBridge, implants }),
    [form, files, services, crownBridge, implants]
  );
  const { data: quote, isPending, isError } = useQuoteQuery(draft);
  const { data: settings } = useSettingsQuery();
  const { data: savedCard } = useSavedCardQuery();
  const checkout = useCheckoutMutation();

  if (isPending) return <LoadingState label="Loading prices" />;
  if (isError) return <ErrorState />;

  const currency = settings?.currency ?? "USD";
  const total = formatMoney(quote.total, currency);

  const pay = (card: CardDetails) => {
    checkout.mutate(
      { draft, card },
      {
        onSuccess: (order) =>
          completeOrder({
            orderId: order.orderId,
            transactionId: order.paymentInfo.transactionId,
          }),
        onError: (error) => {
          // A declined card is reported next to the card fields instead.
          if (!isApiError(error, "CARD_DECLINED")) toast.error(describeCheckoutError(error));
        },
      }
    );
  };

  return (
    <PageCard className="flex flex-col items-center">
      <h1 className="my-5 text-2xl font-bold">Review and pay</h1>
      <section className="w-1/2 border border-detail-label p-4 max-md:w-full">
        <h2 className="text-center font-semibold">Total payment summary</h2>
        <TotalSummary quote={quote} currency={currency} />
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 border-t pt-2 text-sm">
          <dt className="text-detail-label">Due date</dt>
          <dd>{formatDateKey(form.dueDate)}</dd>
          <dt className="text-detail-label">Priority</dt>
          <dd>{PRIORITY_LABELS[form.priority]}</dd>
          <dt className="text-detail-label">Shipping</dt>
          <dd>{SHIPPING_METHOD_LABELS[form.shippingMethod]}</dd>
        </dl>
      </section>
      <p className="my-5 font-bold">Pay: {total}</p>
      <div className="w-1/2 max-md:w-full">
        <CardForm
          payLabel={`Pay ${total}`}
          pending={checkout.isPending}
          declineMessage={
            isApiError(checkout.error, "CARD_DECLINED") ? "Your card was declined." : null
          }
          savedCard={savedCard}
          onPay={pay}
        />
        <button
          type="button"
          disabled={checkout.isPending}
          onClick={backToForm}
          className="mt-6 text-sm font-medium text-primary underline-offset-2 hover:underline disabled:opacity-50"
        >
          Back to the order form
        </button>
      </div>
    </PageCard>
  );
}
