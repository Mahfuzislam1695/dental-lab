"use client";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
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

/** One headline figure of the report. */
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-rule bg-tile p-4 text-left">
      <dt className="text-sm text-label">{label}</dt>
      <dd className="mt-1 text-2xl font-bold text-ink">{value}</dd>
    </div>
  );
}

const usage = (used: number, limit: number | null): string =>
  limit === null ? String(used) : `${used} / ${limit}`;

/** "Subscriptions": which lab is on which plan, and what the subscriptions bring in. */
export function SubscriptionsPage() {
  const report = useSubscriptionReportQuery();
  const settings = useSettingsQuery();

  if (report.isPending || settings.isPending) {
    return (
      <PageCard>
        <PageHeading title="Subscriptions" />
        <LoadingState label="Loading subscriptions" />
      </PageCard>
    );
  }
  if (report.isError || settings.isError) {
    return (
      <PageCard>
        <PageHeading title="Subscriptions" />
        <ErrorState />
      </PageCard>
    );
  }

  const { labs, invoices, monthlyRecurringRevenue } = report.data;
  const { currency } = settings.data;
  const paying = labs.filter((lab) => lab.plan.monthlyPrice > 0);
  const overdue = labs.filter((lab) => lab.status === "past_due");
  const collected = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);

  const column = createColumns<LabSubscription>();
  const columns = column.columns([
    column.accessor("labName", { header: "Lab" }),
    column.accessor((lab) => LAB_TYPE_LABELS[lab.labType], { id: "labType", header: "Lab type" }),
    column.accessor((lab) => lab.plan.name, { id: "plan", header: "Plan" }),
    column.accessor("status", {
      header: "Payment",
      cell: ({ getValue }) =>
        getValue() === "past_due" ? (
          <span className="rounded-2xl bg-inactive-bg px-2 py-1 text-inactive">Overdue</span>
        ) : (
          <span className="rounded-2xl bg-active-bg px-2 py-1 text-active">Up to date</span>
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
    <PageCard>
      <PageHeading title="Subscriptions" />
      <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Figure
          label="Monthly recurring revenue"
          value={formatMoney(monthlyRecurringRevenue, currency)}
        />
        <Figure label="Labs on a paid plan" value={`${paying.length} of ${labs.length}`} />
        <Figure label="Payments overdue" value={String(overdue.length)} />
        <Figure label="Collected so far" value={formatMoney(collected, currency)} />
      </dl>
      <BillingSection title="Labs">
        <DataTable label="Subscriptions" columns={columns} data={labs} />
      </BillingSection>
      <BillingSection title="Invoices">
        <InvoiceTable invoices={invoices} showLab />
      </BillingSection>
    </PageCard>
  );
}
