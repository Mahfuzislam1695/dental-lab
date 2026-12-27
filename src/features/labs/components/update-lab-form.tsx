"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AccountStatusField } from "@/components/shared/account-status-field";
import { AddressFields } from "@/components/shared/address-fields";
import { DeleteRecordButton } from "@/components/shared/delete-record-button";
import { FormSectionTitle } from "@/components/shared/form-field";
import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { ProfileFields } from "@/components/shared/profile-fields";
import { SolidButton } from "@/components/shared/solid-button";
import { isApiError } from "@/lib/api-error";

import type { Lab } from "../api";
import { useDeleteLabMutation, useUpdateLabMutation } from "../queries";
import { updateLabSchema, type UpdateLabInput } from "../schemas";
import { LabCapacityField } from "./lab-fields";

/** The platform admin's edit form for one lab. `lab` must be a client or service lab. */
export function UpdateLabForm({ lab }: { lab: Lab & { userRole: UpdateLabInput["userRole"] } }) {
  const router = useRouter();
  const updateLab = useUpdateLabMutation(lab._id);
  const deleteLab = useDeleteLabMutation();

  const form = useForm<UpdateLabInput>({
    resolver: zodResolver(updateLabSchema),
    defaultValues: {
      firstName: lab.firstName,
      emailAddress: lab.emailAddress,
      contactNumber: lab.contactNumber,
      // Not editable; the schema needs it to decide whether capacity is required.
      userRole: lab.userRole,
      labCapacity: lab.labCapacity?.toString() ?? "",
      status: lab.status,
      country: lab.country ?? "",
      stateName: lab.stateName ?? "",
      city: lab.city ?? "",
      zipCode: lab.zipCode ?? "",
    },
  });

  const onSubmit = (values: UpdateLabInput) => {
    updateLab.mutate(values, {
      onSuccess: () => {
        toast.success("Successfully updated the Lab");
        router.push("/lab");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "DUPLICATE_EMAIL")
            ? "Email address already exist"
            : "Couldn't update the Lab"
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns>
          <div>
            <FormSectionTitle>Lab details</FormSectionTitle>
            <ProfileFields nameLabel="Lab name*" namePlaceholder="First Name" />
            {lab.userRole === "serviceAdmin" && <LabCapacityField />}
            <AccountStatusField label="Lab Status*" />
          </div>
          <AddressFields required />
        </FormColumns>
        <FormActions>
          <SolidButton type="submit" loading={updateLab.isPending}>
            Update Lab
          </SolidButton>
          <DeleteRecordButton
            label="Delete lab"
            question={`Delete ${lab.firstName}?`}
            description="The lab is removed with its employees, patients, dentists and specifications. A lab that has orders or invoices cannot be deleted; set it to inactive instead."
            onDelete={() => deleteLab.mutateAsync(lab._id)}
            successMessage="Successfully deleted the Lab"
            inUseMessage="This lab has orders or invoices. Set it to inactive instead."
            redirectTo="/lab"
          />
        </FormActions>
      </form>
    </FormProvider>
  );
}
