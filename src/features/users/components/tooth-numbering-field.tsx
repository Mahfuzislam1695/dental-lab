"use client";

import { useFormContext } from "react-hook-form";

import { fieldA11y, FormField } from "@/components/shared/form-field";
import { UnderlineSelect } from "@/components/shared/underline-controls";
import { TOOTH_NUMBERING_LABELS } from "@/lib/teeth";
import { TOOTH_NUMBERING_SYSTEMS, type ToothNumbering } from "@/types/user";

/**
 * Chooses how tooth numbers are written on screen. Must be rendered inside a
 * react-hook-form `<FormProvider>` whose values include `toothNumbering`.
 */
export function ToothNumberingField() {
  const {
    register,
    formState: { errors },
  } = useFormContext<{ toothNumbering: ToothNumbering }>();

  return (
    <FormField
      label="Tooth numbering"
      htmlFor="toothNumbering"
      error={errors.toothNumbering?.message}
    >
      <UnderlineSelect
        {...fieldA11y("toothNumbering", errors.toothNumbering?.message)}
        {...register("toothNumbering")}
      >
        {TOOTH_NUMBERING_SYSTEMS.map((system) => (
          <option key={system} value={system}>
            {TOOTH_NUMBERING_LABELS[system]}
          </option>
        ))}
      </UnderlineSelect>
    </FormField>
  );
}
