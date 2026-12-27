"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { SolidButton } from "@/components/shared/solid-button";
import { isApiError } from "@/lib/api-error";
import type { Dentist } from "@/types/dentist";

import { useUpdateDentistMutation } from "../queries";
import { dentistSchema, type DentistInput } from "../schemas";
import { DentistFields } from "./dentist-fields";

/** Edit form for one dentist. */
export function UpdateDentistForm({ dentist }: { dentist: Dentist }) {
  const router = useRouter();
  const updateDentist = useUpdateDentistMutation(dentist._id);

  const form = useForm<DentistInput>({
    resolver: zodResolver(dentistSchema),
    defaultValues: {
      name: dentist.name,
      clinicName: dentist.clinicName,
      contactNumber: dentist.contactNumber,
      emailAddress: dentist.emailAddress,
      licenseNumber: dentist.licenseNumber,
    },
  });

  const onSubmit = (values: DentistInput) => {
    updateDentist.mutate(values, {
      onSuccess: () => {
        toast.success("Successfully updated the dentist");
        router.push("/dentists");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "NOT_FOUND")
            ? "This dentist does not exist any more"
            : "Couldn't update the dentist"
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns>
          <DentistFields />
        </FormColumns>
        <FormActions>
          <SolidButton type="submit" loading={updateDentist.isPending}>
            Update dentist
          </SolidButton>
        </FormActions>
      </form>
    </FormProvider>
  );
}
