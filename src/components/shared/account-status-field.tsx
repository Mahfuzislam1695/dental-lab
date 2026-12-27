"use client";

import { useFormContext } from "react-hook-form";

import type { AccountStatus } from "@/types/user";

import { fieldA11y, FormField } from "./form-field";
import { UnderlineSelect } from "./underline-controls";

/** Active / Inactive select, for any form whose values include `status`. */
export function AccountStatusField({ label }: { label: string }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<{ status: AccountStatus }>();

  return (
    <FormField label={label} htmlFor="status" error={errors.status?.message}>
      <UnderlineSelect {...fieldA11y("status", errors.status?.message)} {...register("status")}>
        <option value="ACTIVE">Active</option>
        <option value="INACTIVE">Inactive</option>
      </UnderlineSelect>
    </FormField>
  );
}
