"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldA11y } from "@/components/shared/form-field";
import { GradientButton } from "@/components/shared/gradient-button";
import { roundedInputClass } from "@/components/shared/rounded-input";

import { useRequestPasswordResetMutation } from "../queries";
import { forgotPasswordSchema, type ForgotPasswordInput } from "../schemas";
import { AuthField } from "./auth-field";
import { DemoInbox } from "./demo-inbox";

/**
 * Asks for the account's email address and starts a password reset. The answer
 * is the same whether or not an account uses the address.
 */
export function ForgotPasswordForm() {
  const requestReset = useRequestPasswordResetMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { emailAddress: "" },
  });

  const onSubmit = (values: ForgotPasswordInput) => {
    requestReset.mutate(values, {
      onError: () => toast.error("Could not send the reset link. Please try again."),
    });
  };

  if (requestReset.isSuccess) {
    return (
      <div className="mt-8">
        <p role="status" className="text-center text-sm text-ink">
          If an account uses this address, a reset link has been sent.
        </p>
        {requestReset.data && (
          <DemoInbox
            mail={{ to: requestReset.data.to, path: requestReset.data.resetPath }}
            linkLabel="Choose a new password"
          />
        )}
        <p className="mt-6 text-center text-sm">
          <button
            type="button"
            onClick={() => requestReset.reset()}
            className="font-medium text-brand-solid-fg underline-offset-2 hover:underline"
          >
            Use another address
          </button>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-2">
      <AuthField label="User email*" htmlFor="emailAddress" error={errors.emailAddress?.message}>
        <input
          type="email"
          autoComplete="username"
          placeholder="user email"
          className={roundedInputClass}
          {...fieldA11y("emailAddress", errors.emailAddress?.message)}
          {...register("emailAddress")}
        />
      </AuthField>

      <div className="mt-10 flex items-center justify-center">
        <GradientButton type="submit" loading={requestReset.isPending}>
          Send reset link
        </GradientButton>
      </div>
    </form>
  );
}
