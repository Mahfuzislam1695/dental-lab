import { formatDate, formatMoney } from "@/lib/format";
import type { BillingOverview } from "@/types/billing";

import { BillingSection } from "./billing-section";
import { formatPlanPrice } from "./plan-price";

interface CurrentPlanCardProps {
  overview: BillingOverview;
  currency: string;
}

/** The plan the lab is on, its price, the period being billed and the next charge. */
export function CurrentPlanCard({ overview, currency }: CurrentPlanCardProps) {
  const { plan, subscription, nextCharge } = overview;
  const pastDue = subscription.status === "past_due";

  return (
    <BillingSection title="Current plan" card>
      <p className="flex flex-wrap items-center gap-2 text-2xl font-bold text-brand-solid-fg">
        {plan.name}
        <span
          className={
            pastDue
              ? "rounded-2xl bg-inactive-bg px-2 py-0.5 text-xs font-medium text-inactive"
              : "rounded-2xl bg-active-bg px-2 py-0.5 text-xs font-medium text-active"
          }
        >
          {pastDue ? "Payment overdue" : "Active"}
        </span>
      </p>
      <p className="text-sm text-label">{plan.description}</p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-label">Price</dt>
        <dd className="font-semibold text-ink">{formatPlanPrice(plan, currency)}</dd>
        <dt className="text-label">Billing period</dt>
        <dd className="font-semibold text-ink">
          {formatDate(subscription.currentPeriodStart)} –{" "}
          {formatDate(subscription.currentPeriodEnd)}
        </dd>
        <dt className="text-label">Next charge</dt>
        <dd className="font-semibold text-ink">
          {nextCharge
            ? `${formatMoney(nextCharge.amount, currency)} on ${formatDate(nextCharge.date)}`
            : "None, the plan is free"}
        </dd>
      </dl>
    </BillingSection>
  );
}
