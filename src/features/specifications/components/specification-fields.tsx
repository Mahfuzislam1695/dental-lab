"use client";

import { useFormContext } from "react-hook-form";

import { fieldA11y, FormField } from "@/components/shared/form-field";
import { UnderlineInput, UnderlineTextarea } from "@/components/shared/underline-controls";

import type { SpecificationInput } from "../schemas";

/**
 * Title and description inputs shared by the add and update forms.
 * Must be rendered inside a react-hook-form `<FormProvider>`.
 */
export function SpecificationFields() {
  const {
    register,
    formState: { errors },
  } = useFormContext<SpecificationInput>();

  return (
    <>
      <FormField label="Title*" htmlFor="title" error={errors.title?.message}>
        <UnderlineInput
          placeholder="Title"
          autoComplete="off"
          {...fieldA11y("title", errors.title?.message)}
          {...register("title")}
        />
      </FormField>
      <FormField label="Description" htmlFor="description" error={errors.description?.message}>
        <UnderlineTextarea
          placeholder="Enter a description"
          {...fieldA11y("description", errors.description?.message)}
          {...register("description")}
        />
      </FormField>
    </>
  );
}
