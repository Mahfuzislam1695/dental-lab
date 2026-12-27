"use client";

import { useState } from "react";

import { AddLink } from "@/components/shared/add-link";
import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { countLabel } from "@/components/shared/count-label";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
import { SearchInput } from "@/components/shared/search-input";
import type { Patient } from "@/types/patient";

import { usePatientsQuery } from "../queries";
import { PatientTable } from "./patient-table";

/** Patients whose full name contains the search text, ignoring case. */
function filterPatients(patients: Patient[], search: string): Patient[] {
  const term = search.trim().toLowerCase();
  return patients.filter((patient) =>
    `${patient.firstName} ${patient.lastName}`.toLowerCase().includes(term)
  );
}

/** "Patients": the patients of the user's lab, searchable by name. */
export function PatientsPage() {
  const [search, setSearch] = useState("");
  const { data: patients, isPending, isError } = usePatientsQuery();

  return (
    <PageCard>
      <PageHeading
        title="Patients"
        description={
          patients &&
          countLabel(patients.length, "patient", filterPatients(patients, search).length)
        }
        action={<AddLink href="/patients/add">Add patient</AddLink>}
      />
      <div className="mb-4">
        <SearchInput label="Search name" value={search} onValueChange={setSearch} />
      </div>
      {isPending ? (
        <LoadingState label="Loading patients" />
      ) : isError ? (
        <ErrorState />
      ) : patients.length === 0 ? (
        <EmptyState
          title="No patients yet"
          description="Add a patient to choose them when placing an order."
        />
      ) : (
        <PatientTable patients={filterPatients(patients, search)} />
      )}
    </PageCard>
  );
}
