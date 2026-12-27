"use client";

import { useId } from "react";
import { useFormContext, type FieldValues, type Path } from "react-hook-form";

import { YES_NO_OPTIONS } from "@/lib/constants/crown-bridge";

interface YesNoFieldProps<TValues extends FieldValues> {
  name: Path<TValues>;
  label: string;
}

/** A question answered with Yes or No, label on the left and choices on the right. */
export function YesNoField<TValues extends FieldValues>({ name, label }: YesNoFieldProps<TValues>) {
  const labelId = useId();
  const { register } = useFormContext<TValues>();

  return (
    <div role="radiogroup" aria-labelledby={labelId} className="grid items-center sm:grid-cols-2">
      <span id={labelId}>{label}</span>
      <div className="flex gap-4">
        {YES_NO_OPTIONS.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-center gap-2 py-2">
            <input
              type="radio"
              value={option.value}
              className="size-5 shrink-0 accent-azure"
              {...register(name)}
            />
            {option.name}
          </label>
        ))}
      </div>
    </div>
  );
}
