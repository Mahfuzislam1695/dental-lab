"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";
import { toast } from "sonner";

import { CardForm, type CardDetails } from "@/components/shared/card-form";
import { SolidButton } from "@/components/shared/solid-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSavedCardQuery } from "@/features/payments/queries";
import { isApiError } from "@/lib/api-error";
import type { BillingOverview } from "@/types/billing";

import { useRemovePaymentMethodMutation, useSavePaymentMethodMutation } from "../queries";
import { BillingSection } from "./billing-section";

const twoDigits = (value: number): string => String(value).padStart(2, "0");

/** The card the subscription is charged to, with the ways to replace and remove it. */
export function PaymentMethodCard({ overview }: { overview: BillingOverview }) {
  const { paymentMethod, plan, subscription } = overview;
  const [open, setOpen] = useState(false);
  const [declineMessage, setDeclineMessage] = useState<string | null>(null);
  const saveCard = useSavePaymentMethodMutation();
  const removeCard = useRemovePaymentMethodMutation();
  const { data: savedCard } = useSavedCardQuery();
  const pastDue = subscription.status === "past_due";

  const save = (card: CardDetails) => {
    setDeclineMessage(null);
    saveCard.mutate(card, {
      onSuccess: () => {
        toast.success(pastDue ? "Card saved and the open payment taken" : "Card saved");
        setOpen(false);
      },
      onError: (error) => {
        if (isApiError(error, "CARD_DECLINED")) {
          setDeclineMessage("Your card was declined. Please try another card.");
        } else {
          toast.error("Couldn't save the card. Please try again.");
        }
      },
    });
  };

  return (
    <BillingSection title="Payment method" card>
      {paymentMethod ? (
        <p className="flex items-center gap-3 rounded-xl border border-rule bg-tile p-3 text-sm text-ink">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-pale-button text-brand-fg">
            <CreditCard aria-hidden className="size-5" />
          </span>
          <span>
            <span className="font-semibold">
              {paymentMethod.brand} <span aria-hidden>••••</span>
              <span className="sr-only">ending in</span> {paymentMethod.last4}
            </span>
            <span className="block text-label">
              Expires {twoDigits(paymentMethod.expMonth)}/{paymentMethod.expYear}
            </span>
          </span>
        </p>
      ) : (
        <p className="text-sm text-label">
          No card on file. A card is saved when you buy a paid plan, or you can add one now.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <SolidButton
          variant="outline"
          className="py-2 max-md:mt-0"
          onClick={() => {
            setDeclineMessage(null);
            setOpen(true);
          }}
        >
          {paymentMethod ? "Replace card" : "Add card"}
        </SolidButton>
        {paymentMethod && plan.monthlyPrice === 0 && (
          <SolidButton
            variant="outline"
            className="py-2 max-md:mt-0"
            loading={removeCard.isPending}
            onClick={() =>
              removeCard.mutate(undefined, {
                onSuccess: () => toast.success("Card removed"),
                onError: () => toast.error("Couldn't remove the card"),
              })
            }
          >
            Remove card
          </SolidButton>
        )}
      </div>
      {paymentMethod && plan.monthlyPrice > 0 && (
        <p className="mt-3 text-xs text-label">
          A paid plan needs a card. To remove it, switch to the free plan first.
        </p>
      )}

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!saveCard.isPending) setOpen(next);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{paymentMethod ? "Replace the card" : "Add a card"}</DialogTitle>
            <DialogDescription>
              {pastDue
                ? "The open payment for your plan is taken from this card right away."
                : "Your plan is charged to this card when it renews. Nothing is charged now."}
            </DialogDescription>
          </DialogHeader>
          <CardForm
            payLabel="Save card"
            pending={saveCard.isPending}
            declineMessage={declineMessage}
            savedCard={savedCard}
            onPay={save}
          />
        </DialogContent>
      </Dialog>
    </BillingSection>
  );
}
