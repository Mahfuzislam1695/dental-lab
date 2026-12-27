"use client";

import { Controller, useFormContext } from "react-hook-form";

import { errorId, FormField } from "@/components/shared/form-field";
import { IconHeading } from "@/components/shared/icon-heading";
import { useDentistsQuery } from "@/features/dentists/queries";
import { usePatientsQuery } from "@/features/patients/queries";
import type { Dentist } from "@/types/dentist";
import type { Patient } from "@/types/patient";

import { NewDentistDialog } from "./new-dentist-dialog";
import { NewPatientDialog } from "./new-patient-dialog";
import { RecordPicker } from "./record-picker";

/** The form values these fields read and write. */
export interface PrescriptionValues {
  patientId: string;
  dentistId: string;
}

const getPatientLabel = (patient: Patient): string =>
  `${patient.firstName} ${patient.lastName} (#${patient.patientNo})`;

const getDentistLabel = (dentist: Dentist): string =>
  dentist.clinicName ? `${dentist.name}, ${dentist.clinicName}` : dentist.name;

interface PrescriptionFieldsProps {
  /**
   * The lab whose patients and dentists are offered. Platform staff pass the
   * lab that owns the order; everyone else works with their own records.
   */
  labId?: string;
}

/** Dentist and patient of an order, picked from the lab's records or added on the spot. */
export function PrescriptionFields({ labId }: PrescriptionFieldsProps) {
  const { data: patients = [] } = usePatientsQuery(labId);
  const { data: dentists = [] } = useDentistsQuery(labId);
  const {
    control,
    setValue,
    formState: { errors },
  } = useFormContext<PrescriptionValues>();
  // New records always go to the signed-in user's own lab.
  const canAddRecords = labId === undefined;

  return (
    <section>
      <IconHeading className="mt-0">Prescription details</IconHeading>
      <div className="grid gap-6 md:grid-cols-2">
        <FormField
          label="Dentist*"
          htmlFor="dentistId"
          error={errors.dentistId?.message}
          className="pt-0 pl-0"
        >
          <div className="flex items-center gap-2">
            <Controller
              control={control}
              name="dentistId"
              render={({ field, fieldState }) => (
                <RecordPicker
                  id="dentistId"
                  records={dentists}
                  value={field.value}
                  onChange={field.onChange}
                  getLabel={getDentistLabel}
                  placeholder="Search dentist"
                  emptyText="No dentist found"
                  invalid={fieldState.invalid}
                  describedBy={fieldState.error ? errorId("dentistId") : undefined}
                />
              )}
            />
            {canAddRecords && (
              <NewDentistDialog
                onCreated={(dentist) =>
                  setValue("dentistId", dentist._id, { shouldValidate: true, shouldDirty: true })
                }
              />
            )}
          </div>
        </FormField>
        <FormField
          label="Patient*"
          htmlFor="patientId"
          error={errors.patientId?.message}
          className="pt-0 pl-0"
        >
          <div className="flex items-center gap-2">
            <Controller
              control={control}
              name="patientId"
              render={({ field, fieldState }) => (
                <RecordPicker
                  id="patientId"
                  records={patients}
                  value={field.value}
                  onChange={field.onChange}
                  getLabel={getPatientLabel}
                  placeholder="Search patient"
                  emptyText="No patient found"
                  invalid={fieldState.invalid}
                  describedBy={fieldState.error ? errorId("patientId") : undefined}
                />
              )}
            />
            {canAddRecords && (
              <NewPatientDialog
                onCreated={(patient) =>
                  setValue("patientId", patient._id, { shouldValidate: true, shouldDirty: true })
                }
              />
            )}
          </div>
        </FormField>
      </div>
    </section>
  );
}
