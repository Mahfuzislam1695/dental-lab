"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CreditCard } from "lucide-react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { SolidButton } from "@/components/shared/solid-button";
import { cardSchema, type CardInput } from "@/lib/payment";

/** A validated card, with the spaces of the number removed. */
export type CardDetails = z.output<typeof cardSchema>;

const EMPTY_CARD: CardInput = { number: "", expiry: "", cvc: "" };

const digitsOnly = (value: string): string => value.replaceAll(/\D/g, "");

/** Groups a card number in fours, as it is printed on the card. */
function formatCardNumber(value: string): string {
  return digitsOnly(value)
    .slice(0, 19)
    .replaceAll(/(\d{4})(?=\d)/g, "$1 ");
}

/** Inserts the slash of MM/YY while the user types. */
function formatExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

const inputClass =
  "min-w-0 bg-transparent text-base text-[#424770] outline-none placeholder:text-[#aab7c4] aria-invalid:text-[#9e2146] dark:text-foreground dark:aria-invalid:text-destructive";

interface CardFormProps {
  /** Text of the pay button, e.g. `Pay $120.00`. */
  payLabel: string;
  /** Line above the pay button. */
  caption?: string;
  pending: boolean;
  /** What the payment gateway said when it refused the last attempt. */
  declineMessage?: string | null;
  /** Card on file, offered for one-click autofill. */
  savedCard?: { last4: string; card: CardInput };
  onPay: (card: CardDetails) => void;
}

/** Card entry and the pay button. What paying does is up to the caller. */
export function CardForm({
  payLabel,
  caption,
  pending,
  declineMessage,
  savedCard,
  onPay,
}: CardFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CardInput, unknown, CardDetails>({
    resolver: zodResolver(cardSchema),
    defaultValues: EMPTY_CARD,
  });
  const cardError =
    errors.number?.message ?? errors.expiry?.message ?? errors.cvc?.message ?? declineMessage;

  return (
    <form onSubmit={handleSubmit(onPay)} noValidate className="w-full">
      {savedCard && (
        <button
          type="button"
          onClick={() => reset(savedCard.card)}
          className="my-4 block text-left hover:underline"
        >
          Last 4 digits: {savedCard.last4} (Click to autofill)
        </button>
      )}

      <fieldset className="flex items-center gap-3 py-1">
        <legend className="sr-only">Card details</legend>
        <CreditCard aria-hidden className="size-5 shrink-0 text-[#aab7c4]" />
        <input
          aria-label="Card number"
          aria-invalid={errors.number ? true : undefined}
          placeholder="Card number"
          inputMode="numeric"
          autoComplete="cc-number"
          className={`${inputClass} flex-1`}
          {...register("number", {
            onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
              setValue("number", formatCardNumber(event.target.value)),
          })}
        />
        <input
          aria-label="Expiration date, MM / YY"
          aria-invalid={errors.expiry ? true : undefined}
          placeholder="MM / YY"
          inputMode="numeric"
          autoComplete="cc-exp"
          className={`${inputClass} w-20`}
          {...register("expiry", {
            onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
              setValue("expiry", formatExpiry(event.target.value)),
          })}
        />
        <input
          aria-label="Security code"
          aria-invalid={errors.cvc ? true : undefined}
          placeholder="CVC"
          inputMode="numeric"
          autoComplete="cc-csc"
          maxLength={4}
          className={`${inputClass} w-14`}
          {...register("cvc", {
            onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
              setValue("cvc", digitsOnly(event.target.value)),
          })}
        />
      </fieldset>

      <div className="mt-4 flex flex-col items-center gap-2">
        {caption && <p>{caption}</p>}
        <SolidButton type="submit" loading={pending}>
          {payLabel}
        </SolidButton>
      </div>

      {cardError && (
        <p role="alert" className="mt-4 text-[red]">
          {cardError}
        </p>
      )}
    </form>
  );
}
