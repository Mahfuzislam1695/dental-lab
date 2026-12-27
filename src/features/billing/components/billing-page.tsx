"use client";

import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { useSettingsQuery } from "@/features/settings/queries";

import { useBillingQuery } from "../queries";
import { BillingSection } from "./billing-section";
import { CurrentPlanCard } from "./current-plan-card";
import { InvoiceTable } from "./invoice-table";
import { PastDueNotice } from "./past-due-notice";
import { PaymentMethodCard } from "./payment-method-card";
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
      <PastDueNotice subscription={overview.subscription} />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <CurrentPlanCard overview={overview} currency={currency} />
        <UsageCard
          plan={overview.plan}
          seatsUsed={overview.seatsUsed}
          ordersThisMonth={overview.ordersThisMonth}
        />
        <PaymentMethodCard overview={overview} />
      </div>
      <BillingSection title="Plans">
        <PlanList
          currentPlanId={overview.plan.id}
          currency={currency}
          paymentMethod={overview.paymentMethod}
        />
      </BillingSection>
      <BillingSection title="Invoices">
        <InvoiceTable invoices={overview.invoices} />
      </BillingSection>
    </PageCard>
  );
}
