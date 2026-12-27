"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";

interface ConfirmPlanDialogProps {
  planName: string;
  /** Set for a paid plan that is charged to the card on file. */
  charge?: { amount: string; card: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending: boolean;
  onConfirm: () => void;
}

/** Asks for confirmation before the lab moves to a free plan, or pays with the card on file. */
export function ConfirmPlanDialog({
  planName,
  charge,
  open,
  onOpenChange,
  pending,
  onConfirm,
}: ConfirmPlanDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Switch to the {planName} plan?</AlertDialogTitle>
          <AlertDialogDescription>
            {charge
              ? `${charge.amount} is charged to ${charge.card} now for the current month. The limits of the ${planName} plan apply right away.`
              : `The limits of the ${planName} plan apply right away. No payment is taken.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={pending} onClick={onConfirm}>
            {pending && <Spinner />}
            {charge ? `Pay ${charge.amount}` : "Switch plan"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
