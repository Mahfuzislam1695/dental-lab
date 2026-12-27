"use client";

import { useFormContext } from "react-hook-form";

import { fieldA11y, FormField } from "@/components/shared/form-field";
import { UnderlineInput } from "@/components/shared/underline-controls";

/** How many open orders a service lab can take. */
export function LabCapacityField() {
  const {
    register,
    formState: { errors },
  } = useFormContext<{ labCapacity: string }>();

  return (
    <FormField label="Lab Capacity*" htmlFor="labCapacity" error={errors.labCapacity?.message}>
      <UnderlineInput
        inputMode="numeric"
        {...fieldA11y("labCapacity", errors.labCapacity?.message)}
        {...register("labCapacity")}
      />
    </FormField>
  );
}
