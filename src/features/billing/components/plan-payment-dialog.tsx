"use client";

import { CardForm, type CardDetails } from "@/components/shared/card-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSavedCardQuery } from "@/features/payments/queries";

interface PlanPaymentDialogProps {
  planName: string;
  /** Text of the pay button, e.g. `Pay $49.00`. */
  payLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending: boolean;
  /** What the payment gateway said when it refused the last attempt. */
  declineMessage: string | null;
  onPay: (card: CardDetails) => void;
}

/** Takes the card payment that moves the lab to a paid plan. */
export function PlanPaymentDialog({
  planName,
  payLabel,
  open,
  onOpenChange,
  pending,
  declineMessage,
  onPay,
}: PlanPaymentDialogProps) {
  const { data: savedCard } = useSavedCardQuery();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Switch to the {planName} plan</DialogTitle>
          <DialogDescription>
            Your card is charged now for the current month. The new limits apply right away.
          </DialogDescription>
        </DialogHeader>
        <CardForm
          payLabel={payLabel}
          pending={pending}
          declineMessage={declineMessage}
          savedCard={savedCard}
          onPay={onPay}
        />
      </DialogContent>
    </Dialog>
  );
}
