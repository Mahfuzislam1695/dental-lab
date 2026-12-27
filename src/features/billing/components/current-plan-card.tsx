import { formatDate } from "@/lib/format";
import type { Plan, Subscription } from "@/types/billing";

import { BillingSection } from "./billing-section";
import { formatPlanPrice } from "./plan-price";

interface CurrentPlanCardProps {
  plan: Plan;
  subscription: Subscription;
  currency: string;
}

/** The plan the lab is on, its price and the period being billed. */
export function CurrentPlanCard({ plan, subscription, currency }: CurrentPlanCardProps) {
  return (
    <BillingSection title="Current plan" card>
      <p className="text-2xl font-bold text-brand-solid">{plan.name}</p>
      <p className="text-sm text-label">{plan.description}</p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-label">Price</dt>
        <dd className="font-semibold text-ink">{formatPlanPrice(plan, currency)}</dd>
        <dt className="text-label">Billing period</dt>
        <dd className="font-semibold text-ink">
          {formatDate(subscription.currentPeriodStart)} –{" "}
          {formatDate(subscription.currentPeriodEnd)}
        </dd>
      </dl>
    </BillingSection>
  );
}
