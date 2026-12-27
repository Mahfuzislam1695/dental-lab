"use client";

import { useFormContext, type FieldValues, type Path } from "react-hook-form";

import type { Option } from "@/lib/constants/option";
import { cn } from "@/lib/utils";

import { ToothIcon } from "../tooth-icon";

interface TileRadioFieldProps<TValues extends FieldValues> {
  name: Path<TValues>;
  /** Shown as the grey hint above the tiles. */
  legend: string;
  options: readonly Option[];
  /** Grid classes that set how many tiles fit in a row. */
  className?: string;
}

/** Radio choices drawn as picture tiles, used for pontic designs and contacts. */
export function TileRadioField<TValues extends FieldValues>({
  name,
  legend,
  options,
  className,
}: TileRadioFieldProps<TValues>) {
  const { register } = useFormContext<TValues>();

  return (
    <fieldset>
      <legend className="text-hint">{legend}</legend>
      <div className={cn("my-2 grid gap-2", className)}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer flex-col items-center border border-pontic-border bg-pontic p-2 text-center has-checked:border-azure has-focus-visible:outline-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              value={option.value}
              className="my-2 size-5 accent-azure"
              {...register(name)}
            />
            <ToothIcon className="size-16 text-azure" />
            <span className="text-[13px] font-semibold">{option.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
