"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { SolidButton } from "@/components/shared/solid-button";

import { useCreatePatientMutation } from "../queries";
import { patientSchema, type PatientInput } from "../schemas";
import { PatientFields } from "./patient-fields";

/** Form that adds a patient to the user's lab. */
export function AddPatientForm() {
  const router = useRouter();
  const createPatient = useCreatePatientMutation();

  const form = useForm<PatientInput>({
    resolver: zodResolver(patientSchema),
    defaultValues: { firstName: "", lastName: "", dateOfBirth: "", gender: "", notes: "" },
  });

  const onSubmit = (values: PatientInput) => {
    createPatient.mutate(values, {
      onSuccess: () => {
        toast.success("Successfully added the patient");
        router.push("/patients");
      },
      onError: () => toast.error("Couldn't add the patient"),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns>
          <PatientFields />
        </FormColumns>
        <FormActions>
          <SolidButton type="submit" loading={createPatient.isPending}>
            Add patient
          </SolidButton>
        </FormActions>
      </form>
    </FormProvider>
  );
}
