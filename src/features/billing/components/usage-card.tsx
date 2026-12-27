import type { Plan } from "@/types/billing";

import { BillingSection } from "./billing-section";
import { UsageMeter } from "./usage-meter";

interface UsageCardProps {
  plan: Plan;
  seatsUsed: number;
  ordersThisMonth: number;
}

/** The lab's employee accounts and orders of this month against the limits of its plan. */
export function UsageCard({ plan, seatsUsed, ordersThisMonth }: UsageCardProps) {
  return (
    <BillingSection title="Usage" card aside={`${plan.name} plan`}>
      <div className="grid gap-5">
        <UsageMeter label="Employees" used={seatsUsed} limit={plan.seats} />
        <UsageMeter label="Orders this month" used={ordersThisMonth} limit={plan.ordersPerMonth} />
      </div>
    </BillingSection>
  );
}
