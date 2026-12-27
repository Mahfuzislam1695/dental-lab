"use client";

import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { useSettingsQuery } from "@/features/settings/queries";

import { useBillingQuery } from "../queries";
import { BillingSection } from "./billing-section";
import { CurrentPlanCard } from "./current-plan-card";
import { InvoiceTable } from "./invoice-table";
import { PlanList } from "./plan-list";
import { UsageCard } from "./usage-card";

/** "Billing": the lab's plan, how much of it is used, the plans on offer and past invoices. */
export function BillingPage() {
  const billing = useBillingQuery();
  const settings = useSettingsQuery();

  if (billing.isPending || settings.isPending) {
    return (
      <PageCard>
        <PageHeading title="Billing" />
        <LoadingState label="Loading billing" />
      </PageCard>
    );
  }
  if (billing.isError || settings.isError) {
    return (
      <PageCard>
        <PageHeading title="Billing" />
        <ErrorState />
      </PageCard>
    );
  }

  const overview = billing.data;
  const { currency } = settings.data;

  return (
    <PageCard>
      <PageHeading title="Billing" />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <CurrentPlanCard
          plan={overview.plan}
          subscription={overview.subscription}
          currency={currency}
        />
        <UsageCard
          plan={overview.plan}
          seatsUsed={overview.seatsUsed}
          ordersThisMonth={overview.ordersThisMonth}
        />
      </div>
      <BillingSection title="Plans">
        <PlanList currentPlanId={overview.plan.id} currency={currency} />
      </BillingSection>
      <BillingSection title="Invoices">
        <InvoiceTable invoices={overview.invoices} />
      </BillingSection>
    </PageCard>
  );
}
