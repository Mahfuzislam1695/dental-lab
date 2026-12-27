"use client";

import { useState } from "react";
import { toast } from "sonner";

import type { CardDetails } from "@/components/shared/card-form";
import { PLANS } from "@/config/plans";
import { isApiError } from "@/lib/api-error";
import { formatMoney } from "@/lib/format";
import type { Plan, PlanId } from "@/types/billing";

import { useChangePlanMutation } from "../queries";
import { ConfirmPlanDialog } from "./confirm-plan-dialog";
import { PlanCard } from "./plan-card";
import { PlanPaymentDialog } from "./plan-payment-dialog";

interface PlanListProps {
  currentPlanId: PlanId;
  currency: string;
}

/**
 * Every plan on offer, side by side. Switching to a free plan asks for a
 * confirmation; a paid plan takes the card payment for the current month.
 */
export function PlanList({ currentPlanId, currency }: PlanListProps) {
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
        {PLANS.map((plan) => (
          <li key={plan.id} className="flex">
            <PlanCard
              plan={plan}
              current={plan.id === currentPlanId}
              currency={currency}
              onSwitch={() => startSwitch(plan)}
            />
          </li>
        ))}
      </ul>
      {target &&
        (target.monthlyPrice > 0 ? (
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
            open={open}
            onOpenChange={onOpenChange}
            pending={isPending}
            onConfirm={() => switchPlan(target)}
          />
        ))}
    </>
  );
}
