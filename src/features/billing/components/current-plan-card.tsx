import { differenceInCalendarDays } from "date-fns";
import { CalendarClock, CircleAlert, CircleCheck } from "lucide-react";

import { formatDate, formatMoney } from "@/lib/format";
import type { BillingOverview } from "@/types/billing";

import { formatPlanPrice } from "./plan-price";

interface CurrentPlanCardProps {
  overview: BillingOverview;
  currency: string;
}

/** `in 12 days`, `tomorrow`, `today`. */
function describeDaysUntil(date: string): string {
  const days = differenceInCalendarDays(new Date(date), new Date());
  if (days <= 0) return "today";
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

/** The plan the lab is on, its price, the period being billed and the next charge. */
export function CurrentPlanCard({ overview, currency }: CurrentPlanCardProps) {
  const { plan, subscription, nextCharge } = overview;
  const pastDue = subscription.status === "past_due";
  const StatusIcon = pastDue ? CircleAlert : CircleCheck;

  return (
    <section
      aria-labelledby="current-plan-heading"
      className="relative overflow-hidden rounded-2xl bg-linear-to-br from-[#0b3b3c] to-[#0e6b68] p-6 text-left text-white shadow-paper-raised max-sm:p-4"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-white/10 blur-2xl"
      />
      <h2
        id="current-plan-heading"
        className="font-mono text-xs tracking-widest text-white/75 uppercase"
      >
        Current plan
      </h2>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <p className="flex flex-wrap items-center gap-3 font-heading text-4xl font-semibold">
          {plan.name}
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 font-sans text-xs font-medium">
            <StatusIcon aria-hidden className="size-3.5" />
            {pastDue ? "Payment overdue" : "Active"}
          </span>
        </p>
        <p className="font-heading text-2xl font-semibold">{formatPlanPrice(plan, currency)}</p>
      </div>
      <p className="mt-2 max-w-xl text-sm text-white/85">{plan.description}</p>
      <dl className="mt-5 grid gap-3 border-t border-white/20 pt-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-white/75">Next charge</dt>
          <dd className="mt-0.5 flex flex-wrap items-center gap-x-2 font-semibold">
            {nextCharge ? (
              <>
                {formatMoney(nextCharge.amount, currency)} on {formatDate(nextCharge.date)}
                <span className="inline-flex items-center gap-1 rounded-full bg-wax px-2 py-0.5 text-xs font-semibold text-[#2a1a00]">
                  <CalendarClock aria-hidden className="size-3.5" />
                  {describeDaysUntil(nextCharge.date)}
                </span>
              </>
            ) : (
              "None, the plan is free"
            )}
          </dd>
        </div>
        <div>
          <dt className="text-white/75">Billing period</dt>
          <dd className="mt-0.5 font-semibold">
            {formatDate(subscription.currentPeriodStart)} –{" "}
            {formatDate(subscription.currentPeriodEnd)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
