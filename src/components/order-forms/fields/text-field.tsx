"use client";

import { useId } from "react";
import { useFormContext, type FieldValues, type Path } from "react-hook-form";

import { UnderlineInput } from "@/components/shared/underline-controls";

interface TextFieldProps<TValues extends FieldValues> {
  name: Path<TValues>;
  label: string;
  /** `number` values are still stored as text, as the order records expect. */
  type?: "text" | "number";
  className?: string;
}

/** A labelled single-line input bound to one value of the surrounding form. */
export function TextField<TValues extends FieldValues>({
  name,
  label,
  type = "text",
  className,
}: TextFieldProps<TValues>) {
  const id = useId();
  const { register } = useFormContext<TValues>();

  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm text-strong/60">
        {label}
      </label>
      <UnderlineInput
        id={id}
        type={type}
        inputMode={type === "number" ? "decimal" : undefined}
        step={type === "number" ? "any" : undefined}
        {...register(name)}
      />
    </div>
  );
}
