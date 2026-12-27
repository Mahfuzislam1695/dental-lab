"use client";

import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { formatMoney } from "@/lib/format";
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

  const heading = (
    <div className="mt-4 [&>div]:mb-0">
      <PageHeading
        title="Billing"
        description="Your plan, what it allows, the card it is charged to and past invoices."
      />
    </div>
  );

  if (billing.isPending || settings.isPending) {
    return (
      <div className="flex flex-col gap-4">
        {heading}
        <PageCard className="mt-0 min-h-0">
          <LoadingState label="Loading billing" />
        </PageCard>
      </div>
    );
  }
  if (billing.isError || settings.isError) {
    return (
      <div className="flex flex-col gap-4">
        {heading}
        <PageCard className="mt-0 min-h-0">
          <ErrorState />
        </PageCard>
      </div>
    );
  }

  const overview = billing.data;
  const { currency } = settings.data;
  const { invoices } = overview;
  const totalPaid = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);

  return (
    <div className="flex flex-col gap-4">
      {heading}
      <PastDueNotice subscription={overview.subscription} />
      <CurrentPlanCard overview={overview} currency={currency} />
      <div className="grid gap-4 lg:grid-cols-2">
        <UsageCard
          plan={overview.plan}
          seatsUsed={overview.seatsUsed}
          ordersThisMonth={overview.ordersThisMonth}
        />
        <PaymentMethodCard overview={overview} />
      </div>
      <BillingSection title="Plans" card aside="Switch at any time. Your orders and data stay.">
        <PlanList
          currentPlanId={overview.plan.id}
          currency={currency}
          paymentMethod={overview.paymentMethod}
        />
      </BillingSection>
      <BillingSection
        title="Invoices"
        card
        aside={
          invoices.length > 0
            ? `${invoices.length} ${invoices.length === 1 ? "invoice" : "invoices"} · ${formatMoney(totalPaid, currency)} paid`
            : undefined
        }
      >
        <InvoiceTable invoices={invoices} />
      </BillingSection>
    </div>
  );
}
