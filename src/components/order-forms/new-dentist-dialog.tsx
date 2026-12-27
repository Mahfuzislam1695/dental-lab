"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldA11y, FormField } from "@/components/shared/form-field";
import { SolidButton } from "@/components/shared/solid-button";
import { UnderlineInput } from "@/components/shared/underline-controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCreateDentistMutation } from "@/features/dentists/queries";
import { dentistSchema, type DentistInput } from "@/features/dentists/schemas";
import type { Dentist } from "@/types/dentist";

import { newRecordTriggerClass } from "./record-trigger";

const EMPTY_DENTIST: DentistInput = {
  name: "",
  clinicName: "",
  contactNumber: "",
  emailAddress: "",
  licenseNumber: "",
};

/** Adds a dentist without leaving the order form, and hands the new record back. */
export function NewDentistDialog({ onCreated }: { onCreated: (dentist: Dentist) => void }) {
  const [open, setOpen] = useState(false);
  const createDentist = useCreateDentistMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DentistInput>({ resolver: zodResolver(dentistSchema), defaultValues: EMPTY_DENTIST });

  const save = (values: DentistInput) => {
    createDentist.mutate(values, {
      onSuccess: (dentist) => {
        toast.success("Dentist added");
        onCreated(dentist);
        reset(EMPTY_DENTIST);
        setOpen(false);
      },
      onError: () => toast.error("Couldn't add the dentist"),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={newRecordTriggerClass}>New dentist</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New dentist</DialogTitle>
          <DialogDescription>
            The dentist is saved to your lab and chosen for this order.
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
            label="Dentist name*"
            htmlFor="newDentistName"
            error={errors.name?.message}
            className="pt-0 pl-0"
          >
            <UnderlineInput
              autoComplete="off"
              {...fieldA11y("newDentistName", errors.name?.message)}
              {...register("name")}
            />
          </FormField>
          <FormField label="Clinic" htmlFor="newDentistClinic" className="pt-0 pl-0">
            <UnderlineInput id="newDentistClinic" autoComplete="off" {...register("clinicName")} />
          </FormField>
          <FormField
            label="Contact number"
            htmlFor="newDentistContact"
            error={errors.contactNumber?.message}
            className="pt-0 pl-0"
          >
            <UnderlineInput
              type="tel"
              autoComplete="off"
              {...fieldA11y("newDentistContact", errors.contactNumber?.message)}
              {...register("contactNumber")}
            />
          </FormField>
          <FormField
            label="Email"
            htmlFor="newDentistEmail"
            error={errors.emailAddress?.message}
            className="pt-0 pl-0"
          >
            <UnderlineInput
              type="email"
              autoComplete="off"
              {...fieldA11y("newDentistEmail", errors.emailAddress?.message)}
              {...register("emailAddress")}
            />
          </FormField>
          <div className="flex justify-end">
            <SolidButton type="submit" loading={createDentist.isPending}>
              Add dentist
            </SolidButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
