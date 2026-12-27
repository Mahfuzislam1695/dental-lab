"use client";

import { Eye } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { AccountStatusBadge } from "@/components/shared/status-badge";
import { TableActionLink } from "@/components/shared/table-action";
import type { UserRole } from "@/types/user";

import type { Lab } from "../api";

const LAB_KIND_LABELS: Partial<Record<UserRole, string>> = {
  admin: "Admin Lab",
  clientAdmin: "Client Lab",
  serviceAdmin: "Service Lab",
};

const column = createColumns<Lab>();

const columns = column.columns([
  column.accessor("firstName", { header: "Lab name" }),
  column.accessor((lab) => LAB_KIND_LABELS[lab.userRole] ?? "", {
    id: "labType",
    header: "Lab type",
  }),
  column.accessor("emailAddress", { header: "Email" }),
  column.accessor("labCapacity", { header: "Lab Capacity" }),
  column.accessor("availableCapacity", { header: "Available Capacity" }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => <AccountStatusBadge status={getValue()} />,
  }),
  column.display({
    id: "action",
    header: "Action",
    cell: ({ row }) => (
      <TableActionLink label="details" href={`/lab/${row.original._id}`}>
        <Eye />
      </TableActionLink>
    ),
  }),
]);

export function LabTable({ labs }: { labs: Lab[] }) {
  return <DataTable label="Labs" columns={columns} data={labs} emptyMessage="No labs found." />;
}
