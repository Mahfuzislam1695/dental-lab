"use client";

import { Building2, CircleAlert, Repeat, Wallet } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { PersonCell } from "@/components/shared/person-cell";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { KpiTile } from "@/features/analytics/components/kpi-tile";
import { useSettingsQuery } from "@/features/settings/queries";
import { formatDate, formatMoney } from "@/lib/format";
import type { LabSubscription } from "@/types/billing";

import { useSubscriptionReportQuery } from "../queries";
import { BillingSection } from "./billing-section";
import { InvoiceTable } from "./invoice-table";

const LAB_TYPE_LABELS: Record<LabSubscription["labType"], string> = {
  clientAdmin: "Client Lab",
  serviceAdmin: "Service Lab",
};

const usage = (used: number, limit: number | null): string =>
  limit === null ? String(used) : `${used} / ${limit}`;

/** "Subscriptions": which lab is on which plan, and what the subscriptions bring in. */
export function SubscriptionsPage() {
  const report = useSubscriptionReportQuery();
  const settings = useSettingsQuery();

  const heading = (
    <div className="mt-4 [&>div]:mb-0">
      <PageHeading
        title="Subscriptions"
        description="Which lab is on which plan, and what the subscriptions bring in."
      />
    </div>
  );

  if (report.isPending || settings.isPending) {
    return (
      <div className="flex flex-col gap-4">
        {heading}
        <PageCard className="mt-0 min-h-0">
          <LoadingState label="Loading subscriptions" />
        </PageCard>
      </div>
    );
  }
  if (report.isError || settings.isError) {
    return (
      <div className="flex flex-col gap-4">
        {heading}
        <PageCard className="mt-0 min-h-0">
          <ErrorState />
        </PageCard>
      </div>
    );
  }

  const { labs, invoices, monthlyRecurringRevenue } = report.data;
  const { currency } = settings.data;
  const paying = labs.filter((lab) => lab.plan.monthlyPrice > 0);
  const overdue = labs.filter((lab) => lab.status === "past_due");
  const collected = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);

  const column = createColumns<LabSubscription>();
  const columns = column.columns([
    column.accessor("labName", {
      header: "Lab",
      cell: ({ row }) => (
        <PersonCell name={row.original.labName} detail={LAB_TYPE_LABELS[row.original.labType]} />
      ),
    }),
    column.accessor((lab) => lab.plan.name, { id: "plan", header: "Plan" }),
    column.accessor("status", {
      header: "Payment",
      cell: ({ getValue }) =>
        getValue() === "past_due" ? (
          <span className="rounded-full bg-inactive-bg px-2.5 py-1 text-xs font-medium text-inactive">
            Overdue
          </span>
        ) : (
          <span className="rounded-full bg-active-bg px-2.5 py-1 text-xs font-medium text-active">
            Up to date
          </span>
        ),
    }),
    column.accessor("currentPeriodEnd", {
      header: "Renews",
      cell: ({ getValue }) => formatDate(getValue()),
    }),
    column.accessor("seatsUsed", {
      header: "Employees",
      cell: ({ row }) => usage(row.original.seatsUsed, row.original.plan.seats),
    }),
    column.accessor("ordersThisMonth", {
      header: "Orders this month",
      cell: ({ row }) => usage(row.original.ordersThisMonth, row.original.plan.ordersPerMonth),
    }),
    column.accessor("totalPaid", {
      header: "Paid so far",
      cell: ({ getValue }) => formatMoney(getValue(), currency),
    }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      {heading}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-4">
        <KpiTile
          label="Monthly recurring revenue"
          value={formatMoney(monthlyRecurringRevenue, currency)}
          hint="What the paid plans bring in each month"
          icon={Repeat}
        />
        <KpiTile
          label="Labs on a paid plan"
          value={`${paying.length} of ${labs.length}`}
          hint={`${labs.length - paying.length} on the free plan`}
          icon={Building2}
          meter={labs.length > 0 ? paying.length / labs.length : null}
        />
        <KpiTile
          label="Payments overdue"
          value={String(overdue.length)}
          hint={
            overdue.length === 0
              ? "Every lab is up to date"
              : overdue.map((lab) => lab.labName).join(", ")
          }
          icon={CircleAlert}
        />
        <KpiTile
          label="Collected so far"
          value={formatMoney(collected, currency)}
          hint={`${invoices.length} ${invoices.length === 1 ? "invoice" : "invoices"}`}
          icon={Wallet}
        />
      </div>
      <BillingSection
        title="Labs"
        card
        aside={`${labs.length} ${labs.length === 1 ? "lab" : "labs"}. Select a row to open the lab.`}
      >
        <DataTable
          label="Subscriptions"
          columns={columns}
          data={labs}
          getRowHref={(lab) => `/lab/${lab.labId}`}
        />
      </BillingSection>
      <BillingSection title="Invoices" card>
        <InvoiceTable invoices={invoices} showLab />
      </BillingSection>
    </div>
  );
}
