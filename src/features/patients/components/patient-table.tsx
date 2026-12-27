"use client";

import { Eye } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { PersonCell } from "@/components/shared/person-cell";
import { TableActionLink } from "@/components/shared/table-action";
import { formatDateKey } from "@/lib/format";
import type { Patient } from "@/types/patient";

import { GENDER_LABELS } from "./patient-format";

const column = createColumns<Patient>();

const columns = column.columns([
  column.accessor((patient) => `${patient.firstName} ${patient.lastName}`, {
    id: "name",
    header: "Name",
    cell: ({ getValue }) => <PersonCell name={getValue()} />,
  }),
  column.accessor("patientNo", {
    header: "Patient No.",
    cell: ({ getValue }) => <span className="font-mono text-label">#{getValue()}</span>,
  }),
  column.accessor("dateOfBirth", {
    header: "Date of birth",
    cell: ({ getValue }) => {
      const dateOfBirth = getValue();
      return dateOfBirth ? formatDateKey(dateOfBirth) : "—";
    },
  }),
  column.accessor("gender", {
    header: "Gender",
    cell: ({ getValue }) => {
      const gender = getValue();
      return gender ? GENDER_LABELS[gender] : "—";
    },
  }),
  column.display({
    id: "action",
    header: "Action",
    cell: ({ row }) => (
      <TableActionLink label="Details" href={`/patients/${row.original._id}`}>
        <Eye />
      </TableActionLink>
    ),
  }),
]);

/** Sortable, paged table of patients. */
export function PatientTable({ patients }: { patients: Patient[] }) {
  return (
    <DataTable
      label="Patients"
      columns={columns}
      data={patients}
      emptyMessage="No patients match your search."
      getRowHref={(patient) => `/patients/${patient._id}`}
    />
  );
}
