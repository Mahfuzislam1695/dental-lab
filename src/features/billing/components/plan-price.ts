import { formatMoney } from "@/lib/format";
import type { Plan } from "@/types/billing";

/** What a plan costs per month, e.g. `$49.00 / month`, or `Free`. */
export function formatPlanPrice(plan: Plan, currency: string): string {
  return plan.monthlyPrice === 0 ? "Free" : `${formatMoney(plan.monthlyPrice, currency)} / month`;
}
