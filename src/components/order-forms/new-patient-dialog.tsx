"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldA11y, FormField } from "@/components/shared/form-field";
import { SolidButton } from "@/components/shared/solid-button";
import { UnderlineInput, UnderlineSelect } from "@/components/shared/underline-controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCreatePatientMutation } from "@/features/patients/queries";
import { patientSchema, type PatientInput } from "@/features/patients/schemas";
import type { Patient } from "@/types/patient";

import { newRecordTriggerClass } from "./record-trigger";

const EMPTY_PATIENT: PatientInput = {
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  gender: "",
  notes: "",
};

/** Adds a patient without leaving the order form, and hands the new record back. */
export function NewPatientDialog({ onCreated }: { onCreated: (patient: Patient) => void }) {
  const [open, setOpen] = useState(false);
  const createPatient = useCreatePatientMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PatientInput>({ resolver: zodResolver(patientSchema), defaultValues: EMPTY_PATIENT });

  const save = (values: PatientInput) => {
    createPatient.mutate(values, {
      onSuccess: (patient) => {
        toast.success("Patient added");
        onCreated(patient);
        reset(EMPTY_PATIENT);
        setOpen(false);
      },
      onError: () => toast.error("Couldn't add the patient"),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={newRecordTriggerClass}>New patient</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New patient</DialogTitle>
          <DialogDescription>
            The patient is saved to your lab and chosen for this order.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => {
            // The dialog is rendered inside the order form; keep the submit from reaching it.
            event.stopPropagation();
            void handleSubmit(save)(event);
          }}
          className="grid gap-4"
        >
          <FormField
            label="First name*"
            htmlFor="newPatientFirstName"
            error={errors.firstName?.message}
            className="pt-0 pl-0"
          >
            <UnderlineInput
              autoComplete="off"
              {...fieldA11y("newPatientFirstName", errors.firstName?.message)}
              {...register("firstName")}
            />
          </FormField>
          <FormField
            label="Last name*"
            htmlFor="newPatientLastName"
            error={errors.lastName?.message}
            className="pt-0 pl-0"
          >
            <UnderlineInput
              autoComplete="off"
              {...fieldA11y("newPatientLastName", errors.lastName?.message)}
              {...register("lastName")}
            />
          </FormField>
          <FormField
            label="Date of birth"
            htmlFor="newPatientDateOfBirth"
            error={errors.dateOfBirth?.message}
            className="pt-0 pl-0"
          >
            <UnderlineInput
              type="date"
              {...fieldA11y("newPatientDateOfBirth", errors.dateOfBirth?.message)}
              {...register("dateOfBirth")}
            />
          </FormField>
          <FormField label="Gender" htmlFor="newPatientGender" className="pt-0 pl-0">
            <UnderlineSelect id="newPatientGender" {...register("gender")}>
              <option value="">Not specified</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </UnderlineSelect>
          </FormField>
          <div className="flex justify-end">
            <SolidButton type="submit" loading={createPatient.isPending}>
              Add patient
            </SolidButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
