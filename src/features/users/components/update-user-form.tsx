"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AccountStatusField } from "@/components/shared/account-status-field";
import { FormSectionTitle } from "@/components/shared/form-field";
import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { ProfileFields } from "@/components/shared/profile-fields";
import { SolidButton } from "@/components/shared/solid-button";
import { isApiError } from "@/lib/api-error";
import type { PublicUser, UserRole } from "@/types/user";

import { useUpdateEmployeeMutation } from "../queries";
import { updateEmployeeSchema, type UpdateEmployeeInput } from "../schemas";
import { UserRoleField } from "./user-role-field";

/** An account with the admin role can be moved back to a platform employee. */
const ADMIN_ACCOUNT_ROLES: readonly UserRole[] = ["employee", "admin"];

/** An admin's edit form for one of their employees. */
export function UpdateUserForm({ user }: { user: PublicUser }) {
  const router = useRouter();
  const updateEmployee = useUpdateEmployeeMutation(user._id);

  const form = useForm<UpdateEmployeeInput>({
    resolver: zodResolver(updateEmployeeSchema),
    defaultValues: {
      firstName: user.firstName,
      emailAddress: user.emailAddress,
      contactNumber: user.contactNumber,
      // Editable for admin accounts only; the schema requires it either way.
      userRole: user.userRole,
      status: user.status,
    },
  });

  const onSubmit = (values: UpdateEmployeeInput) => {
    updateEmployee.mutate(values, {
      onSuccess: () => {
        toast.success("Successfully updated the User");
        router.push("/users");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "DUPLICATE_EMAIL")
            ? "Email address already exist"
            : "Couldn't update the User"
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns className="sm:grid-cols-1 md:w-full md:grid-cols-2">
          <div>
            <FormSectionTitle>User profile details</FormSectionTitle>
            <ProfileFields nameLabel="User name*" namePlaceholder="Full Name" />
            {user.userRole === "admin" && <UserRoleField roles={ADMIN_ACCOUNT_ROLES} />}
            <AccountStatusField label="User Status*" />
          </div>
        </FormColumns>
        <FormActions className="md:w-1/2">
          <SolidButton type="submit" loading={updateEmployee.isPending}>
            Update user
          </SolidButton>
        </FormActions>
      </form>
    </FormProvider>
  );
}
