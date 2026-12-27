"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldA11y } from "@/components/shared/form-field";
import { GradientButton } from "@/components/shared/gradient-button";
import { PasswordInput } from "@/components/shared/password-input";
import { roundedInputClass } from "@/components/shared/rounded-input";
import { DEFAULT_PLAN_ID } from "@/config/plans";
import { usePlansQuery } from "@/features/billing/queries";
import { isApiError } from "@/lib/api-error";
import { PLAN_IDS, type PlanId } from "@/types/billing";

import { useSignupMutation } from "../queries";
import { signupSchema, type SignupInput } from "../schemas";
import { AuthField } from "./auth-field";
import { LabTypeChoice } from "./lab-type-choice";
import { PlanChoice } from "./plan-choice";
import { TermsCheckbox } from "./terms-checkbox";

function isPlanId(value: string | null): value is PlanId {
  return PLAN_IDS.some((id) => id === value);
}

/** Registers a lab with a password of its own and enters the app. */
export function SignupForm() {
  const router = useRouter();
  const signup = useSignupMutation();
  const { data: plans = [] } = usePlansQuery();

  const form = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    // The lab type has no default: one of the two has to be picked.
    defaultValues: {
      firstName: "",
      emailAddress: "",
      contactNumber: "",
      planId: DEFAULT_PLAN_ID,
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });
  const {
    register,
    setValue,
    formState: { errors },
  } = form;

  // A plan button on the landing page links here with `?plan=`. Read after mount so the page
  // itself stays static.
  useEffect(() => {
    const plan = new URLSearchParams(window.location.search).get("plan");
    if (isPlanId(plan)) setValue("planId", plan);
  }, [setValue]);

  const onSubmit = (values: SignupInput) => {
    signup.mutate(values, {
      onSuccess: () => {
        // Every lab starts on the free plan; a paid plan begins when it is paid for in Billing.
        const chosen = plans.find((plan) => plan.id === values.planId);
        const wantsPaidPlan = chosen !== undefined && chosen.monthlyPrice > 0;
        if (wantsPaidPlan) {
          toast.info("Your lab starts on the free plan. Finish the upgrade in Billing.");
        }
        // The app asks a new lab for its address before anything else.
        router.replace(wantsPaidPlan ? "/billing" : "/");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "DUPLICATE_EMAIL")
            ? "An account with this email address already exists"
            : "Could not create the account. Please try again."
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="mt-2">
        <AuthField label="Lab name*" htmlFor="firstName" error={errors.firstName?.message}>
          <input
            type="text"
            autoComplete="organization"
            placeholder="lab name"
            className={roundedInputClass}
            {...fieldA11y("firstName", errors.firstName?.message)}
            {...register("firstName")}
          />
        </AuthField>
        <AuthField
          label="Email address*"
          htmlFor="emailAddress"
          error={errors.emailAddress?.message}
        >
          <input
            type="email"
            autoComplete="username"
            placeholder="lab email"
            className={roundedInputClass}
            {...fieldA11y("emailAddress", errors.emailAddress?.message)}
            {...register("emailAddress")}
          />
        </AuthField>
        <AuthField
          label="Contact number*"
          htmlFor="contactNumber"
          error={errors.contactNumber?.message}
        >
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="contact number"
            className={roundedInputClass}
            {...fieldA11y("contactNumber", errors.contactNumber?.message)}
            {...register("contactNumber")}
          />
        </AuthField>

        <LabTypeChoice />
        <PlanChoice />

        <AuthField label="Password*" htmlFor="password" error={errors.password?.message}>
          <PasswordInput
            autoComplete="new-password"
            placeholder="at least 8 characters"
            maxLength={20}
            className={roundedInputClass}
            {...fieldA11y("password", errors.password?.message)}
            {...register("password")}
          />
        </AuthField>
        <AuthField
          label="Confirm password*"
          htmlFor="confirmPassword"
          error={errors.confirmPassword?.message}
        >
          <PasswordInput
            autoComplete="new-password"
            placeholder="repeat the password"
            maxLength={20}
            className={roundedInputClass}
            {...fieldA11y("confirmPassword", errors.confirmPassword?.message)}
            {...register("confirmPassword")}
          />
        </AuthField>

        <TermsCheckbox registration={register("acceptTerms")} error={errors.acceptTerms?.message} />

        <div className="mt-10 flex items-center justify-center">
          <GradientButton type="submit" loading={signup.isPending}>
            Create account
          </GradientButton>
        </div>
      </form>
    </FormProvider>
  );
}
