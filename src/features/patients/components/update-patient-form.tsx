"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import { DeleteRecordButton } from "@/components/shared/delete-record-button";
import { FormActions, FormColumns } from "@/components/shared/form-layout";
import { SolidButton } from "@/components/shared/solid-button";
import { isApiError } from "@/lib/api-error";
import type { Patient } from "@/types/patient";

import { useDeletePatientMutation, useUpdatePatientMutation } from "../queries";
import { patientSchema, type PatientInput } from "../schemas";
import { PatientFields } from "./patient-fields";

/** Edit form for one patient. */
export function UpdatePatientForm({ patient }: { patient: Patient }) {
  const router = useRouter();
  const updatePatient = useUpdatePatientMutation(patient._id);
  const deletePatient = useDeletePatientMutation();

  const form = useForm<PatientInput>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      notes: patient.notes,
    },
  });

  const onSubmit = (values: PatientInput) => {
    updatePatient.mutate(values, {
      onSuccess: () => {
        toast.success("Successfully updated the patient");
        router.push("/patients");
      },
      onError: (error) =>
        toast.error(
          isApiError(error, "NOT_FOUND")
            ? "This patient does not exist any more"
            : "Couldn't update the patient"
        ),
    });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormColumns>
          <PatientFields />
        </FormColumns>
        <FormActions>
          <SolidButton type="submit" loading={updatePatient.isPending}>
            Update patient
          </SolidButton>
          <DeleteRecordButton
            label="Delete patient"
            question="Delete this patient?"
            description="The patient is removed from your records. Patients with orders cannot be deleted, so the case history stays complete."
            onDelete={() => deletePatient.mutateAsync(patient._id)}
            successMessage="Successfully deleted the Patient"
            inUseMessage="This patient has orders and cannot be deleted"
            redirectTo="/patients"
          />
        </FormActions>
      </form>
    </FormProvider>
  );
}
