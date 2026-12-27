"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { errorId, fieldA11y } from "@/components/shared/form-field";

import { useSendContactMessageMutation } from "../queries";
import { contactSchema, type ContactInput } from "../schemas";

const inputClass =
  "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base outline-none focus:border-[#6f42c1] aria-invalid:border-destructive";

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}

function Field({ id, label, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-gray-700">
        {label}
      </label>
      {children}
      {error && (
        <p id={errorId(id)} role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** The public contact form. Messages land in the platform's support inbox. */
export function ContactForm() {
  const send = useSendContactMessageMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", emailAddress: "", subject: "", message: "" },
  });

  const onSubmit = (values: ContactInput) => {
    send.mutate(values, {
      onSuccess: () => reset(),
      onError: () => toast.error("Could not send the message. Please try again."),
    });
  };

  if (send.isSuccess) {
    return (
      <div role="status" className="rounded-lg bg-[#f3f4f6] p-6">
        <p className="text-lg font-semibold text-gray-900">Thank you, your message was sent.</p>
        <p className="mt-2 text-gray-700">We answer by email as soon as we can.</p>
        <button
          type="button"
          onClick={() => send.reset()}
          className="mt-4 font-medium text-[#6f42c1] underline-offset-2 hover:underline"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Your name*" error={errors.name?.message}>
          <input
            type="text"
            autoComplete="name"
            className={inputClass}
            {...fieldA11y("name", errors.name?.message)}
            {...register("name")}
          />
        </Field>
        <Field id="emailAddress" label="Email address*" error={errors.emailAddress?.message}>
          <input
            type="email"
            autoComplete="email"
            className={inputClass}
            {...fieldA11y("emailAddress", errors.emailAddress?.message)}
            {...register("emailAddress")}
          />
        </Field>
      </div>
      <Field id="subject" label="Subject*" error={errors.subject?.message}>
        <input
          type="text"
          className={inputClass}
          {...fieldA11y("subject", errors.subject?.message)}
          {...register("subject")}
        />
      </Field>
      <Field id="message" label="Message*" error={errors.message?.message}>
        <textarea
          rows={6}
          className={inputClass}
          {...fieldA11y("message", errors.message?.message)}
          {...register("message")}
        />
      </Field>
      <p className="text-sm text-gray-600">Please do not include patient data in this form.</p>
      <div>
        <button
          type="submit"
          disabled={send.isPending}
          aria-busy={send.isPending}
          className="rounded-lg bg-[#6f42c1] px-6 py-2.5 font-medium text-white hover:bg-[#5a32a3] disabled:cursor-not-allowed disabled:opacity-70"
        >
          Send message
        </button>
      </div>
    </form>
  );
}
