"use client";

import { useFormContext } from "react-hook-form";

import { fieldA11y, FormField, FormSectionTitle } from "@/components/shared/form-field";
import { UnderlineInput } from "@/components/shared/underline-controls";

import type { DentistInput } from "../schemas";

/**
 * The two columns of dentist inputs shared by the add and update forms.
 * Must be rendered inside a react-hook-form `<FormProvider>`.
 */
export function DentistFields() {
  const {
    register,
    formState: { errors },
  } = useFormContext<DentistInput>();

  return (
    <>
      <div>
        <FormSectionTitle>Dentist details</FormSectionTitle>
        <FormField label="Dentist name*" htmlFor="name" error={errors.name?.message}>
          <UnderlineInput
            placeholder="Full name"
            autoComplete="off"
            {...fieldA11y("name", errors.name?.message)}
            {...register("name")}
          />
        </FormField>
        <FormField label="Clinic name" htmlFor="clinicName" error={errors.clinicName?.message}>
          <UnderlineInput
            placeholder="Clinic name"
            autoComplete="off"
            {...fieldA11y("clinicName", errors.clinicName?.message)}
            {...register("clinicName")}
          />
        </FormField>
        <FormField
          label="Licence number"
          htmlFor="licenseNumber"
          error={errors.licenseNumber?.message}
        >
          <UnderlineInput
            autoComplete="off"
            {...fieldA11y("licenseNumber", errors.licenseNumber?.message)}
            {...register("licenseNumber")}
          />
        </FormField>
      </div>
      <div>
        <FormSectionTitle>Contact details</FormSectionTitle>
        <FormField
          label="Contact number"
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
        <FormField
          label="Email address"
          htmlFor="emailAddress"
          error={errors.emailAddress?.message}
        >
          <UnderlineInput
            type="email"
            autoComplete="off"
            {...fieldA11y("emailAddress", errors.emailAddress?.message)}
            {...register("emailAddress")}
          />
        </FormField>
      </div>
    </>
  );
}
