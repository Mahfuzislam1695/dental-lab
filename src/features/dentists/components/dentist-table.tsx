"use client";

import { Eye } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { TableActionLink } from "@/components/shared/table-action";
import type { Dentist } from "@/types/dentist";

const column = createColumns<Dentist>();

/** Optional details are stored as empty text when unknown. */
const orDash = (value: string): string => value || "—";

const columns = column.columns([
  column.accessor("name", { header: "Name" }),
  column.accessor("clinicName", {
    header: "Clinic",
    cell: ({ getValue }) => orDash(getValue()),
  }),
  column.accessor("contactNumber", {
    header: "Phone",
    cell: ({ getValue }) => orDash(getValue()),
  }),
  column.accessor("emailAddress", {
    header: "Email",
    cell: ({ getValue }) => orDash(getValue()),
  }),
  column.accessor("licenseNumber", {
    header: "Licence No.",
    cell: ({ getValue }) => orDash(getValue()),
  }),
  column.display({
    id: "action",
    header: "Action",
    cell: ({ row }) => (
      <TableActionLink label="Details" href={`/dentists/${row.original._id}`}>
        <Eye />
      </TableActionLink>
    ),
  }),
]);

/** Sortable, paged table of dentists. */
export function DentistTable({ dentists }: { dentists: Dentist[] }) {
  return (
    <DataTable
      label="Dentists"
      columns={columns}
      data={dentists}
      emptyMessage="No dentists found."
    />
  );
}
