"use client";

import { RecordCard } from "@/components/shared/record-page";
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
    <div className="mt-4 flex flex-col gap-4 [&>div:first-child]:mb-0">
      <PageHeading
        title="Plans"
        description="Changes apply to every lab on the plan from now on: new limits right away, a new price from the next renewal. The pricing on the landing page and at sign-up follows."
      />
      {isPending ? (
        <RecordCard>
          <LoadingState label="Loading plans" />
        </RecordCard>
      ) : plans.isError || settings.isError || !plans.data ? (
        <RecordCard>
          <ErrorState />
        </RecordCard>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          {plans.data.map((plan) => (
            <PlanForm key={plan.id} plan={plan} currency={settings.data.currency} />
          ))}
        </div>
      )}
    </div>
  );
}
