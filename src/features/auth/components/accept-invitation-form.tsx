"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldA11y } from "@/components/shared/form-field";
import { GradientButton } from "@/components/shared/gradient-button";
import { PasswordInput } from "@/components/shared/password-input";
import { roundedInputClass } from "@/components/shared/rounded-input";
import { isApiError } from "@/lib/api-error";
import { ROLE_LABELS } from "@/lib/roles";

import type { InvitationDetails } from "../api";
import { useAcceptInvitationMutation } from "../queries";
import { acceptInvitationSchema, type AcceptInvitationInput } from "../schemas";
import { AuthField } from "./auth-field";
import { TermsCheckbox } from "./terms-checkbox";

interface AcceptInvitationFormProps {
  token: string;
  invitation: InvitationDetails;
}

/** Lets an invited person choose their password, accept the terms and enter the app. */
export function AcceptInvitationForm({ token, invitation }: AcceptInvitationFormProps) {
  const router = useRouter();
  const acceptInvitation = useAcceptInvitationMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AcceptInvitationInput>({
    resolver: zodResolver(acceptInvitationSchema),
    // The token has no input of its own; it travels with the form's values.
    defaultValues: { token, password: "", confirmPassword: "", acceptTerms: false },
  });

  const onSubmit = (values: AcceptInvitationInput) => {
    acceptInvitation.mutate(values, {
      onSuccess: () => {
        toast.success("Welcome to Dental Lab");
        router.replace("/");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "INVALID_TOKEN")
            ? "This invitation is invalid or has expired. Ask your admin to send it again."
            : "Could not accept the invitation. Please try again."
        ),
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-2">
      <p className="mt-6 rounded-lg bg-file-row p-4 text-sm text-ink">
        <span className="font-semibold">{invitation.organizationName}</span> invited you as{" "}
        {ROLE_LABELS[invitation.userRole]}. You will sign in with{" "}
        <span className="font-medium break-all">{invitation.emailAddress}</span>.
      </p>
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
        <GradientButton type="submit" loading={acceptInvitation.isPending}>
          Create my account
        </GradientButton>
      </div>
    </form>
  );
}
