"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { newsletterSchema, type NewsletterInput } from "@/features/auth/schemas";

import { useUnsubscribeNewsletterMutation } from "../queries";

const EMAIL_ID = "unsubscribe-email";
const ERROR_ID = `${EMAIL_ID}-error`;

/**
 * Takes an address off the newsletter list. The link in a newsletter carries
 * the address as `?email=`, so one click on the button is enough.
 */
export function UnsubscribeForm() {
  const unsubscribe = useUnsubscribeNewsletterMutation();
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<NewsletterInput>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { emailAddress: "" },
  });
  const error = errors.emailAddress?.message;

  // Read after mount so the page itself stays static.
  useEffect(() => {
    const email = new URLSearchParams(window.location.search).get("email");
    if (email) setValue("emailAddress", email);
  }, [setValue]);

  if (unsubscribe.isSuccess) {
    return (
      <p role="status" className="rounded-lg bg-[#f3f4f6] p-6 text-gray-900">
        <span className="font-semibold">{unsubscribe.variables.emailAddress}</span> no longer
        receives the newsletter.
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit((input) =>
        unsubscribe.mutate(input, {
          onError: () => toast.error("Could not unsubscribe. Please try again."),
        })
      )}
      noValidate
    >
      <label htmlFor={EMAIL_ID} className="text-sm font-semibold text-gray-700">
        Email address*
      </label>
      <div className="mt-1 flex flex-wrap gap-3">
        <input
          id={EMAIL_ID}
          type="email"
          autoComplete="email"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? ERROR_ID : undefined}
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-base outline-none focus:border-[#6f42c1] aria-invalid:border-destructive"
          {...register("emailAddress")}
        />
        <button
          type="submit"
          disabled={unsubscribe.isPending}
          aria-busy={unsubscribe.isPending}
          className="rounded-lg bg-[#6f42c1] px-6 py-2.5 font-medium text-white hover:bg-[#5a32a3] disabled:cursor-not-allowed disabled:opacity-70"
        >
          Unsubscribe
        </button>
      </div>
      {error && (
        <p id={ERROR_ID} role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
