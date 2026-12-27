"use client";

import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { useCurrentUser } from "@/features/auth/session-context";
import { UpgradeNotice } from "@/features/billing/components/upgrade-notice";
import { useCapability } from "@/features/billing/queries";
import { useOrdersQuery } from "@/features/orders/queries";
import { useSettingsQuery } from "@/features/settings/queries";
import { isClientRole, isServiceRole } from "@/lib/roles";

import { AnalyticsDashboard } from "./analytics-dashboard";

/** "Analytics": headline figures and charts over the orders the signed-in role may see. */
export function AnalyticsPage() {
  const { userRole } = useCurrentUser();
  // Service labs never see amounts; the API hands them zeroed money fields.
  const showMoney = !isServiceRole(userRole);

  const hasAnalytics = useCapability("analytics");
  const orders = useOrdersQuery();
  const settings = useSettingsQuery();

  const isPending =
    hasAnalytics === undefined || orders.isPending || (showMoney && settings.isPending);
  const isError = orders.isError || (showMoney && settings.isError);
  const currency = settings.data?.currency;

  return (
    <div className="flex flex-col gap-4">
      <div className="mt-4 [&>div]:mb-0">
        <PageHeading
          title="Analytics"
          description="How orders, turnaround and amounts have developed."
        />
      </div>
      {isPending ? (
        <PageCard className="mt-0 min-h-0">
          <LoadingState label="Loading analytics" />
        </PageCard>
      ) : !hasAnalytics ? (
        <PageCard className="mt-0 min-h-0">
          <UpgradeNotice capability="analytics" />
        </PageCard>
      ) : isError || !orders.data ? (
        <PageCard className="mt-0 min-h-0">
          <ErrorState />
        </PageCard>
      ) : (
        <AnalyticsDashboard
          orders={orders.data}
          money={
            showMoney && currency
              ? { label: isClientRole(userRole) ? "Spend" : "Revenue", currency }
              : null
          }
        />
      )}
    </div>
  );
}
