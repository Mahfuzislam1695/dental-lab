"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormSectionTitle } from "@/components/shared/form-field";
import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { ProfileFields } from "@/components/shared/profile-fields";
import { SolidButton } from "@/components/shared/solid-button";
import {
  TemporaryPasswordDialog,
  type TemporaryAccount,
} from "@/components/shared/temporary-password-dialog";
import { useCurrentUser } from "@/features/auth/session-context";
import { isApiError, type ApiErrorCode } from "@/lib/api-error";
import { getCreatableEmployeeRole } from "@/lib/roles";

import { useCreateEmployeeMutation } from "../queries";
import { createEmployeeSchema, type CreateEmployeeInput } from "../schemas";
import { UserRoleField } from "./user-role-field";

const CREATE_ERRORS: Partial<Record<ApiErrorCode, string>> = {
  DUPLICATE_EMAIL: "Email address already exist",
  PLAN_LIMIT: "Your plan's employee limit is reached. Upgrade the plan in Billing.",
};

export function AddUserForm() {
  const router = useRouter();
  const { userRole } = useCurrentUser();
  const createEmployee = useCreateEmployeeMutation();
  const [created, setCreated] = useState<TemporaryAccount | null>(null);
  // Each kind of admin can create exactly one kind of employee.
  const employeeRole = getCreatableEmployeeRole(userRole);

  const form = useForm<CreateEmployeeInput>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      firstName: "",
      emailAddress: "",
      contactNumber: "",
      userRole: employeeRole,
    },
  });

  const onSubmit = (values: CreateEmployeeInput) => {
    createEmployee.mutate(values, {
      // The list opens once the temporary password has been noted.
      onSuccess: ({ account, temporaryPassword }) =>
        setCreated({ emailAddress: account.emailAddress, temporaryPassword }),
      onError: (error) => {
        const message = isApiError(error) ? CREATE_ERRORS[error.code] : undefined;
        toast.error(message ?? "Couldn't Add the User");
      },
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns className="md:w-full">
          <div>
            <FormSectionTitle>User profile details</FormSectionTitle>
            <ProfileFields nameLabel="User name*" namePlaceholder="Full Name" />
            <UserRoleField roles={employeeRole ? [employeeRole] : []} />
          </div>
        </FormColumns>
        <FormActions className="md:w-1/2">
          <SolidButton type="submit" loading={createEmployee.isPending}>
            Add user
          </SolidButton>
        </FormActions>
      </form>
      {created && (
        <TemporaryPasswordDialog
          key={created.temporaryPassword}
          account={created}
          onDone={() => router.push("/users")}
        />
      )}
    </FormProvider>
  );
}
