"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldA11y, FormField } from "@/components/shared/form-field";
import { SolidButton } from "@/components/shared/solid-button";
import { UnderlineInput, UnderlineTextarea } from "@/components/shared/underline-controls";
import { CAPABILITY_LABELS } from "@/config/plans";
import { fromCents } from "@/lib/format";
import { PLAN_CAPABILITIES, type Plan } from "@/types/billing";

import { useUpdatePlanMutation } from "../queries";
import { planSchema, type PlanInput } from "../schemas";
import { formatPlanPrice } from "./plan-price";

const limitToText = (limit: number | null): string => (limit === null ? "" : String(limit));

/** The platform admin's form for the commercial terms of one plan. */
export function PlanForm({ plan, currency }: { plan: Plan; currency: string }) {
  const updatePlan = useUpdatePlanMutation(plan.id);
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<PlanInput>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      name: plan.name,
      description: plan.description,
      monthlyPrice: fromCents(plan.monthlyPrice),
      seats: limitToText(plan.seats),
      ordersPerMonth: limitToText(plan.ordersPerMonth),
      capabilities: plan.capabilities,
      features: plan.features.join("\n"),
    },
  });
  // Field ids are prefixed with the plan, as three of these forms share the page.
  const id = (field: string): string => `${plan.id}-${field}`;

  const onSubmit = (values: PlanInput) => {
    updatePlan.mutate(values, {
      onSuccess: () => {
        toast.success(`${values.name} plan saved`);
        reset(values);
      },
      onError: () => toast.error("Couldn't save the plan"),
    });
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-label={`${plan.name} plan`}
      className="flex flex-col rounded-2xl border border-rule bg-surface px-6 pb-6 shadow-paper max-sm:px-4"
    >
      <div className="-mx-6 flex items-baseline justify-between gap-3 rounded-t-2xl border-b border-rule bg-pale-button px-6 py-4 text-left max-sm:-mx-4 max-sm:px-4">
        <h2 className="text-lg font-semibold text-ink">{plan.name}</h2>
        <p className="font-heading font-semibold text-ink">{formatPlanPrice(plan, currency)}</p>
      </div>
      <FormField label="Name*" htmlFor={id("name")} error={errors.name?.message}>
        <UnderlineInput {...fieldA11y(id("name"), errors.name?.message)} {...register("name")} />
      </FormField>
      <FormField
        label="Description"
        htmlFor={id("description")}
        error={errors.description?.message}
      >
        <UnderlineInput
          {...fieldA11y(id("description"), errors.description?.message)}
          {...register("description")}
        />
      </FormField>
      <FormField
        label={`Price per month (${currency})*`}
        htmlFor={id("monthlyPrice")}
        error={errors.monthlyPrice?.message}
      >
        <UnderlineInput
          inputMode="decimal"
          placeholder="0 for a free plan"
          {...fieldA11y(id("monthlyPrice"), errors.monthlyPrice?.message)}
          {...register("monthlyPrice")}
        />
      </FormField>
      <FormField label="Employee accounts" htmlFor={id("seats")} error={errors.seats?.message}>
        <UnderlineInput
          inputMode="numeric"
          placeholder="Empty for unlimited"
          {...fieldA11y(id("seats"), errors.seats?.message)}
          {...register("seats")}
        />
      </FormField>
      <FormField
        label="Orders per month"
        htmlFor={id("ordersPerMonth")}
        error={errors.ordersPerMonth?.message}
      >
        <UnderlineInput
          inputMode="numeric"
          placeholder="Empty for unlimited"
          {...fieldA11y(id("ordersPerMonth"), errors.ordersPerMonth?.message)}
          {...register("ordersPerMonth")}
        />
      </FormField>
      <div role="group" aria-labelledby={id("unlocks")} className="pt-5 text-left text-sm text-ink">
        <p id={id("unlocks")} className="mb-2 text-base text-label">
          Unlocks
        </p>
        {PLAN_CAPABILITIES.map((capability) => (
          <label key={capability} className="flex items-center gap-2 py-1">
            <input
              type="checkbox"
              value={capability}
              className="size-4 accent-brand-solid"
              {...register("capabilities")}
            />
            {CAPABILITY_LABELS[capability]}
          </label>
        ))}
      </div>
      <FormField
        label="Selling points, one per line"
        htmlFor={id("features")}
        error={errors.features?.message}
      >
        <UnderlineTextarea
          rows={4}
          {...fieldA11y(id("features"), errors.features?.message)}
          {...register("features")}
        />
      </FormField>
      <div className="mt-6">
        <SolidButton type="submit" loading={updatePlan.isPending} disabled={!isDirty}>
          Save {plan.name}
        </SolidButton>
      </div>
    </form>
  );
}
