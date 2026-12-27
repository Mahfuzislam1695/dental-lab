"use client";

import { useFormContext } from "react-hook-form";

import { fieldA11y, FormField } from "./form-field";
import { UnderlineInput } from "./underline-controls";

interface ProfileValues {
  firstName: string;
  emailAddress: string;
  contactNumber: string;
}

interface ProfileFieldsProps {
  nameLabel: string;
  namePlaceholder: string;
}

/**
 * Name, email and contact number inputs shared by the user and lab forms.
 * Must be rendered inside a react-hook-form `<FormProvider>` whose values
 * include these three fields.
 */
export function ProfileFields({ nameLabel, namePlaceholder }: ProfileFieldsProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext<ProfileValues>();

  return (
    <>
      <FormField label={nameLabel} htmlFor="firstName" error={errors.firstName?.message}>
        <UnderlineInput
          placeholder={namePlaceholder}
          autoComplete="off"
          {...fieldA11y("firstName", errors.firstName?.message)}
          {...register("firstName")}
        />
      </FormField>
      <FormField label="Email address*" htmlFor="emailAddress" error={errors.emailAddress?.message}>
        <UnderlineInput
          type="email"
          autoComplete="off"
          {...fieldA11y("emailAddress", errors.emailAddress?.message)}
          {...register("emailAddress")}
        />
      </FormField>
      <FormField
        label="Contact number*"
        htmlFor="contactNumber"
        error={errors.contactNumber?.message}
      >
        <UnderlineInput
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          {...fieldA11y("contactNumber", errors.contactNumber?.message)}
          {...register("contactNumber")}
        />
      </FormField>
    </>
  );
}
