"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { errorId } from "@/components/shared/form-field";
import { ProfileSection } from "@/components/shared/profile-section";
import { SolidButton } from "@/components/shared/solid-button";
import { UnderlineInput } from "@/components/shared/underline-controls";
import { useCurrentUser } from "@/features/auth/session-context";
import { isApiError } from "@/lib/api-error";

import { useDisableMfaMutation, useEnableMfaMutation, useSetupMfaMutation } from "../queries";
import { mfaCodeSchema, type MfaCodeInput } from "../schemas";

/** Splits a secret into groups of four, which is easier to type into an app. */
const groupSecret = (secret: string): string => secret.match(/.{1,4}/g)?.join(" ") ?? secret;

interface CodeFormProps {
  /** Text of the submit button. */
  action: string;
  isPending: boolean;
  onSubmit: (input: MfaCodeInput, reset: () => void) => void;
}

/** The six-digit code of the authenticator app, with its submit button. */
function CodeForm({ action, isPending, onSubmit }: CodeFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MfaCodeInput>({
    resolver: zodResolver(mfaCodeSchema),
    defaultValues: { code: "" },
  });
  const error = errors.code?.message;

  return (
    <form
      onSubmit={handleSubmit((input) => onSubmit(input, reset))}
      noValidate
      className="mt-4 flex flex-wrap items-end gap-4"
    >
      <div>
        <label htmlFor="mfa-code" className="mb-2 block text-base text-label">
          Code from your authenticator app*
        </label>
        <UnderlineInput
          id="mfa-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="123456"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId("mfa-code") : undefined}
          className="w-48"
          {...register("code")}
        />
        {error && (
          <p id={errorId("mfa-code")} role="alert" className="mt-0.5 text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
      <SolidButton type="submit" loading={isPending}>
        {action}
      </SolidButton>
    </form>
  );
}

const wrongCode = (error: unknown): string =>
  isApiError(error, "INVALID_TOKEN")
    ? "The code is not correct. Enter the current code of the app."
    : "Something went wrong. Please try again.";

/**
 * Lets the signed-in user switch two-step sign-in on and off. Switching on
 * means adding a secret to an authenticator app and proving it with one code.
 */
export function TwoStepSection() {
  const user = useCurrentUser();
  const setup = useSetupMfaMutation();
  const enable = useEnableMfaMutation();
  const disable = useDisableMfaMutation();

  return (
    <ProfileSection
      title="Two-step sign-in"
      description="Besides your password, signing in asks for a code from an authenticator app such as Google Authenticator, Microsoft Authenticator or 1Password."
    >
      {user.mfaEnabled ? (
        <>
          <p role="status" className="text-sm font-medium text-active">
            Two-step sign-in is on.
          </p>
          <CodeForm
            action="Switch off"
            isPending={disable.isPending}
            onSubmit={(input, reset) =>
              disable.mutate(input, {
                onSuccess: () => {
                  toast.success("Two-step sign-in is switched off");
                  setup.reset();
                  reset();
                },
                onError: (error) => toast.error(wrongCode(error)),
              })
            }
          />
        </>
      ) : setup.data ? (
        <>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-ink">
            <li>
              Add an account in your authenticator app and enter this key:
              <output
                aria-label="Set-up key"
                className="mt-2 block w-fit rounded-lg border border-service-border bg-file-row px-3 py-2 font-mono text-sm tracking-wider break-all select-all"
              >
                {groupSecret(setup.data.secret)}
              </output>
              <a
                href={setup.data.uri}
                className="mt-2 inline-block font-medium text-brand-solid-fg underline-offset-2 hover:underline"
              >
                Or open the authenticator app on this device
              </a>
            </li>
            <li>Enter the 6-digit code the app shows.</li>
          </ol>
          <CodeForm
            action="Switch on"
            isPending={enable.isPending}
            onSubmit={(input) =>
              enable.mutate(input, {
                onSuccess: () => toast.success("Two-step sign-in is switched on"),
                onError: (error) => toast.error(wrongCode(error)),
              })
            }
          />
        </>
      ) : (
        <SolidButton
          variant="outline"
          loading={setup.isPending}
          onClick={() =>
            setup.mutate(undefined, {
              onError: () => toast.error("Couldn't start the set-up. Please try again."),
            })
          }
        >
          Set up two-step sign-in
        </SolidButton>
      )}
    </ProfileSection>
  );
}
