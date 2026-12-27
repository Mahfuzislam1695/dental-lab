"use client";

import { useFormContext } from "react-hook-form";

import { fieldA11y, FormField } from "@/components/shared/form-field";
import { UnderlineSelect } from "@/components/shared/underline-controls";
import { ROLE_LABELS } from "@/lib/roles";
import type { UserRole } from "@/types/user";

/**
 * Role select of the user forms, offering only `roles`. Must be rendered
 * inside a react-hook-form `<FormProvider>` whose values include `userRole`.
 */
export function UserRoleField({ roles }: { roles: readonly UserRole[] }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<{ userRole: UserRole }>();

  return (
    <FormField label="User role*" htmlFor="userRole" error={errors.userRole?.message}>
      <UnderlineSelect
        {...fieldA11y("userRole", errors.userRole?.message)}
        {...register("userRole")}
      >
        {roles.map((role) => (
          <option key={role} value={role}>
            {ROLE_LABELS[role]}
          </option>
        ))}
      </UnderlineSelect>
    </FormField>
  );
}
