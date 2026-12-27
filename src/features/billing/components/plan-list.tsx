"use client";

import { useState } from "react";
import { toast } from "sonner";

import type { CardDetails } from "@/components/shared/card-form";
import { isApiError } from "@/lib/api-error";
import { formatMoney } from "@/lib/format";
import type { PaymentMethod, Plan, PlanId } from "@/types/billing";

import { useChangePlanMutation, usePlansQuery } from "../queries";
import { ConfirmPlanDialog } from "./confirm-plan-dialog";
import { PlanCard } from "./plan-card";
import { PlanPaymentDialog } from "./plan-payment-dialog";

interface PlanListProps {
  currentPlanId: PlanId;
  currency: string;
  /** The card on file, which pays for a paid plan without being typed in again. */
  paymentMethod: PaymentMethod | null;
}

/**
 * Every plan on offer, side by side. Switching to a free plan asks for a
 * confirmation; a paid plan takes the card payment for the current month.
 */
export function PlanList({ currentPlanId, currency, paymentMethod }: PlanListProps) {
  const { data: plans = [] } = usePlansQuery();
  const currentPrice = plans.find((plan) => plan.id === currentPlanId)?.monthlyPrice;

  const priceNote = (plan: Plan): string | undefined => {
    if (currentPrice === undefined || plan.id === currentPlanId) return undefined;
    const diff = plan.monthlyPrice - currentPrice;
    if (diff === 0) return "Same price as your plan";
    return `${formatMoney(Math.abs(diff), currency)} ${diff > 0 ? "more" : "less"} per month`;
  };
  // The target outlives `open` so the dialog keeps its text while it closes.
  const [target, setTarget] = useState<Plan | null>(null);
  const [open, setOpen] = useState(false);
  const [declineMessage, setDeclineMessage] = useState<string | null>(null);
  const changePlan = useChangePlanMutation();
  const { isPending } = changePlan;

  const startSwitch = (plan: Plan) => {
    setDeclineMessage(null);
    setTarget(plan);
    setOpen(true);
  };

  const onOpenChange = (next: boolean) => {
    if (!isPending) setOpen(next);
  };

  const switchPlan = (plan: Plan, card?: CardDetails) => {
    setDeclineMessage(null);
    changePlan.mutate(
      { planId: plan.id, card },
      {
        onSuccess: () => {
          toast.success(`Your lab is now on the ${plan.name} plan`);
          setOpen(false);
        },
        onError: (error) => {
          if (isApiError(error, "CARD_DECLINED")) {
            setDeclineMessage("Your card was declined. Please try another card.");
            if (paymentMethod) {
              toast.error("The card on file was declined. Replace it under Payment method.");
              setOpen(false);
            }
          } else if (isApiError(error, "EMAIL_NOT_VERIFIED")) {
            toast.error("Confirm your email address first. The link is in the notice at the top.");
            setOpen(false);
          } else if (isApiError(error, "PLAN_LIMIT")) {
            toast.error(
              `Your lab has more employees than the ${plan.name} plan allows. Remove employee accounts first, or choose a larger plan.`
            );
            setOpen(false);
          } else {
            toast.error("Couldn't change the plan. Please try again.");
          }
        },
      }
    );
  };

  return (
    <>
      <ul className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <li key={plan.id} className="flex">
            <PlanCard
              plan={plan}
              current={plan.id === currentPlanId}
              currency={currency}
              priceNote={priceNote(plan)}
              upgrade={currentPrice !== undefined && plan.monthlyPrice > currentPrice}
              onSwitch={() => startSwitch(plan)}
            />
          </li>
        ))}
      </ul>
      {target &&
        (target.monthlyPrice > 0 && !paymentMethod ? (
          <PlanPaymentDialog
            planName={target.name}
            payLabel={`Pay ${formatMoney(target.monthlyPrice, currency)}`}
            open={open}
            onOpenChange={onOpenChange}
            pending={isPending}
            declineMessage={declineMessage}
            onPay={(card) => switchPlan(target, card)}
          />
        ) : (
          <ConfirmPlanDialog
            planName={target.name}
            charge={
              target.monthlyPrice > 0 && paymentMethod
                ? {
                    amount: formatMoney(target.monthlyPrice, currency),
                    card: `${paymentMethod.brand} •••• ${paymentMethod.last4}`,
                  }
                : undefined
            }
            open={open}
            onOpenChange={onOpenChange}
            pending={isPending}
            onConfirm={() => switchPlan(target)}
          />
        ))}
    </>
  );
}
