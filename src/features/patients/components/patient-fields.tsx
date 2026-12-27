"use client";

import { useFormContext } from "react-hook-form";

import { fieldA11y, FormField, FormSectionTitle } from "@/components/shared/form-field";
import {
  UnderlineInput,
  UnderlineSelect,
  UnderlineTextarea,
} from "@/components/shared/underline-controls";
import { GENDERS } from "@/types/patient";

import type { PatientInput } from "../schemas";
import { GENDER_LABELS } from "./patient-format";

/**
 * The two columns of patient inputs shared by the add and update forms.
 * Must be rendered inside a react-hook-form `<FormProvider>`.
 */
export function PatientFields() {
  const {
    register,
    formState: { errors },
  } = useFormContext<PatientInput>();

  return (
    <>
      <div>
        <FormSectionTitle>Patient details</FormSectionTitle>
        <FormField label="First name*" htmlFor="firstName" error={errors.firstName?.message}>
          <UnderlineInput
            placeholder="First name"
            autoComplete="off"
            {...fieldA11y("firstName", errors.firstName?.message)}
            {...register("firstName")}
          />
        </FormField>
        <FormField label="Last name*" htmlFor="lastName" error={errors.lastName?.message}>
          <UnderlineInput
            placeholder="Last name"
            autoComplete="off"
            {...fieldA11y("lastName", errors.lastName?.message)}
            {...register("lastName")}
          />
        </FormField>
        <FormField label="Date of birth" htmlFor="dateOfBirth" error={errors.dateOfBirth?.message}>
          <UnderlineInput
            type="date"
            {...fieldA11y("dateOfBirth", errors.dateOfBirth?.message)}
            {...register("dateOfBirth")}
          />
        </FormField>
        <FormField label="Gender" htmlFor="gender" error={errors.gender?.message}>
          <UnderlineSelect {...fieldA11y("gender", errors.gender?.message)} {...register("gender")}>
            <option value="">Not specified</option>
            {GENDERS.map((gender) => (
              <option key={gender} value={gender}>
                {GENDER_LABELS[gender]}
              </option>
            ))}
          </UnderlineSelect>
        </FormField>
      </div>
      <div>
        <FormSectionTitle>Additional information</FormSectionTitle>
        <FormField label="Notes" htmlFor="notes" error={errors.notes?.message}>
          <UnderlineTextarea
            rows={5}
            placeholder="Allergies, preferences or anything the lab should know"
            {...fieldA11y("notes", errors.notes?.message)}
            {...register("notes")}
          />
        </FormField>
      </div>
    </>
  );
}
