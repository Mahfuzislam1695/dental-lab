"use client";

import { fieldA11y } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { MONTHS } from "@/lib/constants/months";
import type { PublicUser } from "@/types/user";

import { FilterField } from "./filter-field";

interface PayoutFiltersProps {
  currentYear: number;
  /** `null` while the year box is empty. */
  year: number | null;
  onYearChange: (year: number | null) => void;
  month: number | null;
  onMonthChange: (month: number | null) => void;
  /** Labs offered by the lab filter. Omit to hide the filter. */
  labs?: Pick<PublicUser, "_id" | "firstName">[];
  /** `_id` of the selected lab; empty for all labs. */
  labId: string;
  onLabChange: (labId: string) => void;
}

const YEAR_ID = "payout-year";
const MONTH_ID = "payout-month";
const LAB_ID = "payout-lab";

/** Year, month and lab choices above the payout report. */
export function PayoutFilters({
  currentYear,
  year,
  onYearChange,
  month,
  onMonthChange,
  labs,
  labId,
  onLabChange,
}: PayoutFiltersProps) {
  const isFutureYear = year !== null && year > currentYear;
  const yearError = isFutureYear ? "Enter a valid year" : undefined;

  return (
    <div
      role="group"
      aria-label="Report filters"
      className="flex items-start gap-4 max-md:flex-col max-md:items-stretch"
    >
      <FilterField label="Year" htmlFor={YEAR_ID} error={yearError} className="md:w-52">
        <Input
          type="number"
          min={currentYear - 100}
          max={currentYear}
          value={year ?? ""}
          onChange={(event) => {
            const value = event.target.valueAsNumber;
            onYearChange(Number.isNaN(value) ? null : value);
          }}
          {...fieldA11y(YEAR_ID, yearError)}
        />
      </FilterField>

      <FilterField label="Month" htmlFor={MONTH_ID} className="md:min-w-32">
        <NativeSelect
          id={MONTH_ID}
          className="w-full"
          value={month ?? ""}
          disabled={year === null || isFutureYear}
          onChange={(event) => onMonthChange(Number(event.target.value) || null)}
        >
          <NativeSelectOption value="" />
          {MONTHS.map(({ value, label }) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </FilterField>

      {labs && (
        <FilterField label="Client/Service Lab" htmlFor={LAB_ID} className="md:min-w-48">
          <NativeSelect
            id={LAB_ID}
            className="w-full"
            value={labId}
            onChange={(event) => onLabChange(event.target.value)}
          >
            <NativeSelectOption value="">All</NativeSelectOption>
            {labs.map((lab) => (
              <NativeSelectOption key={lab._id} value={lab._id}>
                {lab.firstName}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FilterField>
      )}
    </div>
  );
}
