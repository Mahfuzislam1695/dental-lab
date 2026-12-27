"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { newsletterSchema, type NewsletterInput } from "@/features/auth/schemas";

import { useSubscribeNewsletterMutation } from "../queries";

const EMAIL_ID = "newsletter-email";
const ERROR_ID = `${EMAIL_ID}-error`;

/** Email form in the footer that adds the visitor to the newsletter list. */
export function NewsletterSignup() {
  const subscribe = useSubscribeNewsletterMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewsletterInput>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { emailAddress: "" },
  });
  const error = errors.emailAddress?.message;

  const onSubmit = handleSubmit((input) => {
    subscribe.mutate(input, {
      onSuccess: () => {
        toast.success("Thanks, you are subscribed");
        reset();
      },
      onError: () => toast.error("Could not subscribe. Please try again."),
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="mt-4">
      <label htmlFor={EMAIL_ID} className="sr-only">
        Email address
      </label>
      <div className="flex">
        <input
          id={EMAIL_ID}
          type="email"
          autoComplete="email"
          placeholder="Your email"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? ERROR_ID : undefined}
          className="min-w-0 flex-1 rounded-l-lg bg-white px-3 py-2 text-sm text-[#14282a] placeholder:text-[#5b6f71]"
          {...register("emailAddress")}
        />
        <button
          type="submit"
          disabled={subscribe.isPending}
          aria-busy={subscribe.isPending}
          className="rounded-r-lg bg-wax px-4 py-2 text-sm font-semibold text-[#2a1a00] hover:bg-[#f7bd62] disabled:cursor-not-allowed disabled:opacity-70"
        >
          Subscribe
        </button>
      </div>
      {error && (
        <p id={ERROR_ID} role="alert" className="mt-2 text-sm text-red-100">
          {error}
        </p>
      )}
      <p className="mt-2 text-sm text-nav-muted">
        You can{" "}
        <Link href="/unsubscribe" className="underline">
          unsubscribe
        </Link>{" "}
        at any time.
      </p>
    </form>
  );
}
