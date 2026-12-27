"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { SolidButton } from "@/components/shared/solid-button";

import { useCreateDentistMutation } from "../queries";
import { dentistSchema, type DentistInput } from "../schemas";
import { DentistFields } from "./dentist-fields";

/** Form that adds a dentist to the user's lab. */
export function AddDentistForm() {
  const router = useRouter();
  const createDentist = useCreateDentistMutation();

  const form = useForm<DentistInput>({
    resolver: zodResolver(dentistSchema),
    defaultValues: {
      name: "",
      clinicName: "",
      contactNumber: "",
      emailAddress: "",
      licenseNumber: "",
    },
  });

  const onSubmit = (values: DentistInput) => {
    createDentist.mutate(values, {
      onSuccess: () => {
        toast.success("Successfully added the dentist");
        router.push("/dentists");
      },
      onError: () => toast.error("Couldn't add the dentist"),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns>
          <DentistFields />
        </FormColumns>
        <FormActions>
          <SolidButton type="submit" loading={createDentist.isPending}>
            Add dentist
          </SolidButton>
        </FormActions>
      </form>
    </FormProvider>
  );
}
