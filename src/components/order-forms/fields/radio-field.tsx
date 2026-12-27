"use client";

import { useFormContext, type FieldValues, type Path } from "react-hook-form";

import type { Option } from "@/lib/constants/option";
import { cn } from "@/lib/utils";

interface RadioFieldProps<TValues extends FieldValues> {
  name: Path<TValues>;
  legend: string;
  options: readonly Option[];
  /** Lays the choices out side by side. */
  row?: boolean;
  /** Called after the user picks another choice. */
  onValueChange?: () => void;
  className?: string;
}

/** A group of radio buttons bound to one value of the surrounding form. */
export function RadioField<TValues extends FieldValues>({
  name,
  legend,
  options,
  row = false,
  onValueChange,
  className,
}: RadioFieldProps<TValues>) {
  const { register } = useFormContext<TValues>();

  return (
    <fieldset className={className}>
      <legend className="text-strong/60">{legend}</legend>
      <div className={cn("flex", row ? "flex-wrap gap-x-4" : "flex-col")}>
        {options.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-center gap-2 py-2">
            <input
              type="radio"
              value={option.value}
              className="size-5 shrink-0 accent-azure"
              {...register(name, { onChange: onValueChange })}
            />
            {option.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
