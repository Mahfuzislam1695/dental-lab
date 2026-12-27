"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

export interface RadioFilterOption<TValue extends string> {
  value: TValue;
  label: string;
}

interface RadioFilterProps<TValue extends string> {
  /** Accessible name of the group. */
  legend: string;
  options: readonly RadioFilterOption<TValue>[];
  value: TValue;
  onChange: (value: TValue) => void;
  className?: string;
  /** Extra controls placed after the options, e.g. a sort menu. */
  children?: React.ReactNode;
}

/** A row of mutually exclusive filter choices. */
export function RadioFilter<TValue extends string>({
  legend,
  options,
  value,
  onChange,
  className,
  children,
}: RadioFilterProps<TValue>) {
  const name = useId();

  return (
    <fieldset className={cn("flex flex-wrap items-center gap-2", className)}>
      <legend className="sr-only">{legend}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-rule bg-surface px-3 py-1 text-left text-sm text-ink-soft transition-colors hover:border-brand-solid-fg has-checked:border-brand-solid-fg has-checked:bg-pale-button has-checked:font-medium has-checked:text-brand-solid-fg has-focus-visible:outline-2 has-focus-visible:outline-ring"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
      {children}
    </fieldset>
  );
}
