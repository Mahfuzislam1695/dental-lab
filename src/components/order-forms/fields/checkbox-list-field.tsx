"use client";

import { useFormContext, type FieldValues, type Path } from "react-hook-form";

interface CheckboxListFieldProps<TValues extends FieldValues> {
  /** Name of a string-array value of the surrounding form. */
  name: Path<TValues>;
  /** Accessible name of the group. */
  legend: string;
  options: readonly string[];
  className?: string;
}

/** A list of checkboxes whose ticked labels form one array value. */
export function CheckboxListField<TValues extends FieldValues>({
  name,
  legend,
  options,
  className,
}: CheckboxListFieldProps<TValues>) {
  const { register } = useFormContext<TValues>();

  return (
    <fieldset className={className}>
      <legend className="sr-only">{legend}</legend>
      {options.map((option) => (
        <label key={option} className="flex cursor-pointer items-center gap-2 py-2">
          <input
            type="checkbox"
            value={option}
            className="size-5 shrink-0 accent-azure"
            {...register(name)}
          />
          {option}
        </label>
      ))}
    </fieldset>
  );
}
