"use client";

import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { ErrorState, LoadingState } from "@/components/shared/states";
import { useSettingsQuery } from "@/features/settings/queries";

import { usePlansQuery } from "../queries";
import { PlanForm } from "./plan-form";

/** "Plans": the platform admin sets what each plan costs, allows and unlocks. */
export function PlansPage() {
  const plans = usePlansQuery();
  const settings = useSettingsQuery();
  // The placeholder plans must not seed the forms: wait for the stored ones.
  const isPending = plans.isPending || plans.isPlaceholderData || settings.isPending;

  return (
    <PageCard>
      <PageHeading title="Plans" />
      <p className="mb-4 text-left text-sm text-label">
        Changes apply to every lab on the plan from now on: new limits right away, a new price from
        the next renewal. The pricing on the landing page and at sign-up follows.
      </p>
      {isPending ? (
        <LoadingState label="Loading plans" />
      ) : plans.isError || settings.isError || !plans.data ? (
        <ErrorState />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {plans.data.map((plan) => (
            <PlanForm key={plan.id} plan={plan} currency={settings.data.currency} />
          ))}
        </div>
      )}
    </PageCard>
  );
}
