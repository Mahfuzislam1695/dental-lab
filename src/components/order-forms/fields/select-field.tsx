"use client";

import { useId } from "react";
import { useFormContext, type FieldValues, type Path } from "react-hook-form";

import { UnderlineSelect } from "@/components/shared/underline-controls";

interface SelectFieldProps<TValues extends FieldValues> {
  name: Path<TValues>;
  label: string;
  options: readonly string[];
  className?: string;
}

/** A labelled drop-down bound to one value of the surrounding form. */
export function SelectField<TValues extends FieldValues>({
  name,
  label,
  options,
  className,
}: SelectFieldProps<TValues>) {
  const id = useId();
  const { register } = useFormContext<TValues>();

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-label">
        {label}
      </label>
      <UnderlineSelect id={id} {...register(name)}>
        <option value="" />
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </UnderlineSelect>
    </div>
  );
}
