"use client";

import { useFormContext } from "react-hook-form";

import { errorId } from "@/components/shared/form-field";
import { LAB_TYPE_LABELS, LAB_TYPES, type LabType } from "@/features/labs/schemas";

/**
 * Client Lab / Service Lab radios. Must be rendered inside a react-hook-form
 * `<FormProvider>` whose values include `userRole`.
 */
export function LabTypeChoice() {
  const {
    register,
    formState: { errors },
  } = useFormContext<{ userRole: LabType }>();
  const error = errors.userRole?.message;

  return (
    <fieldset className="mt-6" aria-describedby={error ? errorId("userRole") : undefined}>
      <legend className="ml-3 text-sm font-bold tracking-wide text-gray-700">Lab type*</legend>
      <div className="mt-2 ml-3 flex flex-wrap gap-6">
        {LAB_TYPES.map((type) => (
          <label key={type} className="flex cursor-pointer items-center gap-2 text-base text-ink">
            <input type="radio" value={type} className="accent-azure" {...register("userRole")} />
            {LAB_TYPE_LABELS[type]}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId("userRole")} role="alert" className="mt-1 ml-3 text-xs text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
