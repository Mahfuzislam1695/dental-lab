"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { AddressFields } from "@/components/shared/address-fields";
import { fieldA11y, FormField, FormSectionTitle } from "@/components/shared/form-field";
import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { InvitationDialog } from "@/components/shared/invitation-dialog";
import { ProfileFields } from "@/components/shared/profile-fields";
import { SolidButton } from "@/components/shared/solid-button";
import { UnderlineSelect } from "@/components/shared/underline-controls";
import type { DemoMail } from "@/lib/mock/accounts";
import { isApiError } from "@/lib/api-error";

import { useCreateLabMutation } from "../queries";
import { createLabSchema, LAB_TYPE_LABELS, LAB_TYPES, type CreateLabInput } from "../schemas";
import { LabCapacityField } from "./lab-fields";

export function AddLabForm() {
  const router = useRouter();
  const createLab = useCreateLabMutation();
  const [created, setCreated] = useState<DemoMail | null>(null);

  const form = useForm<CreateLabInput>({
    resolver: zodResolver(createLabSchema),
    // The lab type has no default: the select starts on its empty option.
    defaultValues: {
      firstName: "",
      emailAddress: "",
      contactNumber: "",
      labCapacity: "",
      country: "",
      stateName: "",
      city: "",
      zipCode: "",
    },
  });
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const labType = useWatch({ control, name: "userRole" });

  const onSubmit = (values: CreateLabInput) => {
    createLab.mutate(values, {
      // The list opens once the invitation has been noted.
      onSuccess: ({ invitation }) => setCreated(invitation),
      onError: (error) =>
        toast.error(
          isApiError(error, "DUPLICATE_EMAIL") ? "Lab Email already exist" : "Couldn't add the Lab"
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns>
          <div>
            <FormSectionTitle>Lab Details</FormSectionTitle>
            <ProfileFields nameLabel="Lab name*" namePlaceholder="Lab Name" />
            <FormField label="Lab Type*" htmlFor="userRole" error={errors.userRole?.message}>
              <UnderlineSelect
                {...fieldA11y("userRole", errors.userRole?.message)}
                {...register("userRole")}
              >
                <option value="" />
                {LAB_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {LAB_TYPE_LABELS[type]}
                  </option>
                ))}
              </UnderlineSelect>
            </FormField>
            {labType === "serviceAdmin" && <LabCapacityField />}
          </div>
          <AddressFields />
        </FormColumns>
        <FormActions>
          <SolidButton type="submit" loading={createLab.isPending}>
            Add Lab
          </SolidButton>
        </FormActions>
      </form>
      {created && (
        <InvitationDialog
          key={created.path}
          invitation={created}
          onDone={() => router.push("/lab")}
        />
      )}
    </FormProvider>
  );
}
